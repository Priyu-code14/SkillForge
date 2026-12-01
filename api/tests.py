from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from accounts.models import TargetRole
from interviews.models import InterviewQuestion
from skills.models import Skill


class ApiFlowTests(APITestCase):
    def setUp(self):
        self.py = Skill.objects.create(name="Python", category="Programming")
        self.dj = Skill.objects.create(name="Django", category="Backend")
        self.sql = Skill.objects.create(name="MySQL", category="Database")
        self.role = TargetRole.objects.create(name="Python Developer")
        self.q = InterviewQuestion.objects.create(
            question="What is a decorator?", category="Python", difficulty="Easy")

    def login(self):
        r = self.client.post("/api/auth/register/", {
            "username": "priya", "password": "Str0ngPass!1"}, format="json")
        self.assertEqual(r.status_code, 201)

    def test_requires_auth(self):
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 403)

    def test_register_login_logout(self):
        self.login()
        self.assertEqual(self.client.get("/api/auth/me/").data["username"], "priya")
        self.client.post("/api/auth/logout/")
        self.assertEqual(self.client.get("/api/auth/me/").status_code, 403)
        r = self.client.post("/api/auth/login/", {"username": "priya", "password": "bad"}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_full_flow_scores_are_real(self):
        self.login()
        # skills: Python Advanced, Django Beginner, MySQL not tracked
        self.client.post("/api/skills/", {"skill": self.py.id, "level": "Advanced"}, format="json")
        self.client.post("/api/skills/", {"skill": self.dj.id, "level": "Beginner"}, format="json")
        self.assertEqual(self.client.get("/api/skills/").data[0]["score"], 90)
        # project covering Python only
        p = self.client.post("/api/projects/", {
            "name": "SkillForge", "description": "x", "status": "In Progress",
            "skills": [self.py.id]}, format="json")
        self.assertEqual(p.status_code, 201)
        # job
        j = self.client.post("/api/jobs/", {
            "job_title": "Backend Dev",
            "raw_description": "Required: Python, Django, MySQL."}, format="json")
        self.assertEqual(j.data["required_count"], 3)
        jid = j.data["id"]
        m = self.client.get(f"/api/jobs/{jid}/match/").data["summary"]
        self.assertEqual((m["matched"], m["partial"], m["missing"]), (1, 1, 1))
        # readiness: skill = (1+0.5)/3 = 50 ; project = 1/3 = 33.3 ; interview 0 ; portfolio 0
        r = self.client.get(f"/api/jobs/{jid}/readiness/").data
        self.assertEqual(r["skill_score"], 50.0)
        self.assertEqual(r["project_score"], 33.3)
        self.assertEqual(r["total_score"], round(50 * .35 + 33.3 * .25, 1))
        self.assertEqual(self.client.post(f"/api/jobs/{jid}/readiness/").status_code, 201)
        # roadmap generated only for non-matched required skills
        self.assertEqual(self.client.post(f"/api/jobs/{jid}/roadmap/").data["created"], 6)
        rm = self.client.get(f"/api/jobs/{jid}/roadmap/").data
        self.assertEqual(rm["total"], 6)
        gid = rm["goals"][0]["id"]
        self.client.patch(f"/api/goals/{gid}/", {"status": "Completed"}, format="json")
        self.assertEqual(self.client.get(f"/api/jobs/{jid}/roadmap/").data["completed"], 1)
        # interviews
        self.assertEqual(self.client.post(f"/api/interviews/{self.q.id}/practice/",
                                          {"confidence": 4}, format="json").status_code, 201)
        self.assertEqual(self.client.post(f"/api/interviews/{self.q.id}/practice/",
                                          {"confidence": 9}, format="json").status_code, 400)
        d = self.client.get("/api/dashboard/").data
        self.assertEqual(d["interviews"]["practiced"], 1)
        self.assertEqual(d["readiness"]["job_id"], jid)
        self.assertEqual(d["next_goal"]["job_id"], jid)

    def test_data_is_isolated_per_user(self):
        self.login()
        pid = self.client.post("/api/projects/", {"name": "A", "description": "x"}, format="json").data["id"]
        self.client.post("/api/auth/logout/")
        User.objects.create_user("other", password="Str0ngPass!1")
        self.client.login(username="other", password="Str0ngPass!1")
        self.assertEqual(self.client.get(f"/api/projects/{pid}/").status_code, 404)


class ReplacementTests(APITestCase):
    def setUp(self):
        self.py = Skill.objects.create(name="Python", category="Programming")
        self.client.post("/api/auth/register/", {"username": "p", "password": "Str0ngPass!1"}, format="json")

    def test_root_redirects_to_react_and_old_pages_are_gone(self):
        self.assertEqual(self.client.get("/").status_code, 302)
        self.assertEqual(self.client.get("/")["Location"], "/app/")
        for old in ["/accounts/login/", "/skills/", "/jobs/", "/projects/", "/interviews/"]:
            self.assertEqual(self.client.get(old).status_code, 404, old)

    def test_reanalyze_and_interview_tabs(self):
        j = self.client.post("/api/jobs/", {"job_title": "T", "raw_description": "Python"}, format="json").data
        Skill.objects.create(name="Django", category="Backend")
        r = self.client.post(f"/api/jobs/{j['id']}/reanalyze/").data
        self.assertEqual(r["required_count"], 1)
        self.client.post("/api/skills/", {"skill": self.py.id, "level": "Beginner"}, format="json")
        q = InterviewQuestion.objects.create(question="Q?", category="Python", difficulty="Easy")
        self.assertEqual(len(self.client.get("/api/interviews/skills/").data["questions"]), 1)
        self.client.post(f"/api/interviews/{q.id}/practice/", {"confidence": 5, "notes": "ok"}, format="json")
        pr = self.client.get("/api/interviews/progress/").data
        self.assertEqual((pr["practiced"], pr["sessions"][0]["notes"]), (1, "ok"))
        self.assertEqual(self.client.get("/api/interviews/projects/").data["questions"], [])
        self.assertTrue("project_blocks" not in self.client.get("/api/resume/").data)
