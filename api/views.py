"""
SkillForge REST API (Django REST Framework).

All endpoints live under /api/, use session authentication + CSRF, and
only ever return data belonging to the logged-in user.
"""
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.db.models import Avg, Count
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Profile, TargetRole
from interviews.models import InterviewQuestion, InterviewSession
from jobs.models import JobAnalysis, JobSkill
from projects.models import Project
from readiness.models import ReadinessSnapshot
from resume.models import Resume
from roadmap.models import Goal, SkillStepTemplate
from skills.models import Skill, UserSkill

from . import services
from .services import ALLOWED_EXTENSIONS, _auto_add_projects, _evaluate_skill_match as _eval, _generic_steps
from .serializers import (
    GoalSerializer, JobSerializer, LoginSerializer, ProjectSerializer,
    QuestionSerializer, RegisterSerializer, SkillSerializer,
    TargetRoleSerializer, UserSkillSerializer, UserSkillWriteSerializer,
)


def _user_payload(user):
    profile = getattr(user, "profile", None)
    role = profile.target_role if profile else None
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "target_role": TargetRoleSerializer(role).data if role else None,
    }


# ---------------------------------------------------------------- auth
class CsrfView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = User.objects.create_user(
            username=s.validated_data["username"],
            email=s.validated_data.get("email", ""),
            password=s.validated_data["password"],
        )
        login(request, user)
        return Response(_user_payload(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        s = LoginSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = authenticate(request, **s.validated_data)
        if user is None:
            return Response({"detail": "Invalid username or password."},
                            status=status.HTTP_400_BAD_REQUEST)
        login(request, user)
        return Response(_user_payload(user))


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(_user_payload(request.user))

    def patch(self, request):
        """Set the target role: {"target_role": <TargetRole id or null>}"""
        role = None
        role_id = request.data.get("target_role")
        if role_id:
            role = get_object_or_404(TargetRole, id=role_id)
        profile, _ = Profile.objects.get_or_create(user=request.user)
        profile.target_role = role
        profile.save()
        return Response(_user_payload(request.user))


class RoleListView(APIView):
    def get(self, request):
        return Response(TargetRoleSerializer(TargetRole.objects.all(), many=True).data)


# ----------------------------------------------------------- dashboard
class DashboardView(APIView):
    def get(self, request):
        u = request.user
        skills = UserSkill.objects.filter(user=u).select_related("skill")
        projects = Project.objects.filter(user=u)
        sessions = InterviewSession.objects.filter(user=u)
        avg = sessions.aggregate(a=Avg("confidence"))["a"]
        snap = (ReadinessSnapshot.objects.filter(user=u)
                .select_related("job_analysis").order_by("-created_at").first())
        job = JobAnalysis.objects.filter(user=u).order_by("-created_at").first()
        history = ReadinessSnapshot.objects.filter(user=u).order_by("created_at")
        focus = snap.job_analysis if snap else job
        nxt = (Goal.objects.filter(user=u, job_analysis=focus).exclude(status="Completed")
               .select_related("skill").order_by("order").first()) if focus else None
        return Response({
            "next_goal": ({"id": nxt.id, "title": nxt.title, "phase": nxt.phase,
                           "skill": nxt.skill.name if nxt.skill else None,
                           "job_id": focus.id} if nxt else None),
            "user": _user_payload(u),
            "skills": UserSkillSerializer(skills, many=True).data,
            "projects": {
                "total": projects.count(),
                "completed": projects.filter(status="Completed").count(),
                "in_progress": projects.filter(status="In Progress").count(),
            },
            "interviews": {
                "practiced": sessions.count(),
                "average_confidence": round(avg, 1) if avg is not None else None,
            },
            "readiness": {
                "score": snap.total_score if snap else None,
                "breakdown": ({"skills": snap.skill_score, "projects": snap.project_score,
                               "interview": snap.interview_score, "resume": snap.portfolio_score}
                              if snap else None),
                "job_id": snap.job_analysis_id if snap else None,
                "history": [
                    {"date": h.created_at.date().isoformat(), "score": h.total_score}
                    for h in history
                ][-12:],
            },
            "latest_job": ({"id": job.id, "job_title": job.job_title} if job else None),
        })


# -------------------------------------------------------------- skills
class SkillCatalogView(APIView):
    def get(self, request):
        return Response(SkillSerializer(Skill.objects.order_by("name"), many=True).data)


class UserSkillListView(APIView):
    def get(self, request):
        qs = UserSkill.objects.filter(user=request.user).select_related("skill")
        return Response(UserSkillSerializer(qs, many=True).data)

    def post(self, request):
        s = UserSkillWriteSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        level = s.validated_data["level"]
        obj, created = UserSkill.objects.update_or_create(
            user=request.user, skill=s.validated_data["skill"],
            defaults={"level": level, "score": services.LEVEL_SCORES[level]},
        )
        return Response(UserSkillSerializer(obj).data,
                        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class UserSkillDetailView(APIView):
    def delete(self, request, pk):
        get_object_or_404(UserSkill, pk=pk, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ------------------------------------------------------------ projects
class ProjectListView(APIView):
    def get(self, request):
        qs = Project.objects.filter(user=request.user).prefetch_related("skills")
        return Response(ProjectSerializer(qs, many=True).data)

    def post(self, request):
        s = ProjectSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        s.save(user=request.user)
        return Response(s.data, status=status.HTTP_201_CREATED)


class ProjectDetailView(APIView):
    def _get(self, request, pk):
        return get_object_or_404(Project, pk=pk, user=request.user)

    def get(self, request, pk):
        return Response(ProjectSerializer(self._get(request, pk)).data)

    def put(self, request, pk):
        s = ProjectSerializer(self._get(request, pk), data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        return Response(s.data)

    patch = put

    def delete(self, request, pk):
        self._get(request, pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------- jobs
class JobListView(APIView):
    def get(self, request):
        qs = JobAnalysis.objects.filter(user=request.user).order_by("-created_at")
        return Response(JobSerializer(qs, many=True).data)

    def post(self, request):
        s = JobSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        job = s.save(user=request.user)
        required, preferred = job.extract_skills()      # existing extractor
        for sk in required:
            JobSkill.objects.create(job_analysis=job, skill=sk, requirement_type="Required")
        for sk in preferred:
            JobSkill.objects.create(job_analysis=job, skill=sk, requirement_type="Preferred")
        return Response(JobSerializer(job).data, status=status.HTTP_201_CREATED)


class JobDetailView(APIView):
    def _get(self, request, pk):
        return get_object_or_404(JobAnalysis, pk=pk, user=request.user)

    def get(self, request, pk):
        job = self._get(request, pk)
        data = JobSerializer(job).data
        data["skills"] = [
            {"id": js.skill_id, "name": js.skill.name, "requirement": js.requirement_type}
            for js in job.job_skills.select_related("skill")
        ]
        return Response(data)

    def delete(self, request, pk):
        self._get(request, pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class JobReanalyzeView(APIView):
    def post(self, request, pk):
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        job.job_skills.all().delete()
        required, preferred = job.extract_skills()
        for sk in required:
            JobSkill.objects.create(job_analysis=job, skill=sk, requirement_type="Required")
        for sk in preferred:
            JobSkill.objects.create(job_analysis=job, skill=sk, requirement_type="Preferred")
        return Response(JobSerializer(job).data)


class JobMatchView(APIView):
    def get(self, request, pk):
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        return Response({"job": {"id": job.id, "job_title": job.job_title},
                         **services.match_payload(request.user, job)})


# ----------------------------------------------------------- readiness
class ReadinessView(APIView):
    def get(self, request, pk):
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        history = ReadinessSnapshot.objects.filter(
            user=request.user, job_analysis=job).order_by("created_at")
        return Response({
            "job": {"id": job.id, "job_title": job.job_title},
            **services.compute_readiness(request.user, job),
            "history": [{"date": h.created_at.date().isoformat(), "score": h.total_score}
                        for h in history][-12:],
        })

    def post(self, request, pk):
        """Save today's readiness as a snapshot (so progress can be tracked)."""
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        r = services.compute_readiness(request.user, job)
        ReadinessSnapshot.objects.create(
            user=request.user, job_analysis=job,
            skill_score=r["skill_score"], project_score=r["project_score"],
            interview_score=r["interview_score"], portfolio_score=r["portfolio_score"],
            total_score=r["total_score"],
        )
        return Response(r, status=status.HTTP_201_CREATED)


# ------------------------------------------------------------- roadmap
class RoadmapView(APIView):
    def get(self, request, pk):
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        goals = (Goal.objects.filter(user=request.user, job_analysis=job)
                 .select_related("skill").order_by("order"))
        total = goals.count()
        done = goals.filter(status="Completed").count()
        nxt = goals.exclude(status="Completed").first()
        return Response({
            "job": {"id": job.id, "job_title": job.job_title},
            "goals": GoalSerializer(goals, many=True).data,
            "total": total, "completed": done,
            "progress": round(done / total * 100, 1) if total else 0,
            "next_goal": GoalSerializer(nxt).data if nxt else None,
        })

    def post(self, request, pk):
        """Generate roadmap goals for every Required skill that is not MATCHED."""
        job = get_object_or_404(JobAnalysis, pk=pk, user=request.user)
        order = Goal.objects.filter(user=request.user, job_analysis=job).count()
        created = 0
        for js in job.job_skills.filter(requirement_type="Required").select_related("skill"):
            result = _eval(request.user, js.skill)
            if result["status"] == "Matched":
                continue
            priority = "High" if result["status"] == "Missing" else "Medium"
            templates = SkillStepTemplate.objects.filter(skill=js.skill).order_by("order")
            steps = ([(t.phase, t.title, t.description) for t in templates]
                     if templates.exists() else _generic_steps(js.skill.name))
            for phase, title, description in steps:
                if Goal.objects.filter(user=request.user, job_analysis=job,
                                       skill=js.skill, title=title).exists():
                    continue
                order += 1
                created += 1
                Goal.objects.create(user=request.user, job_analysis=job, skill=js.skill,
                                    title=title, description=description, phase=phase,
                                    priority=priority, order=order)
        return Response({"created": created}, status=status.HTTP_201_CREATED)


class GoalDetailView(APIView):
    def patch(self, request, pk):
        goal = get_object_or_404(Goal, pk=pk, user=request.user)
        new = request.data.get("status")
        if new not in dict(Goal.STATUS_CHOICES):
            return Response({"status": ["Invalid status."]}, status=400)
        goal.status = new
        goal.save()
        return Response(GoalSerializer(goal).data)


# ---------------------------------------------------------- interviews
def _user_questions(user):
    profile = getattr(user, "profile", None)
    role = profile.target_role if profile else None
    qs = (InterviewQuestion.objects.filter(target_role=role)
          if role else InterviewQuestion.objects.none())
    if not qs.exists():
        qs = InterviewQuestion.objects.filter(target_role__isnull=True, project__isnull=True)
    return qs.order_by("difficulty", "created_at")


class InterviewHomeView(APIView):
    def get(self, request):
        sessions = InterviewSession.objects.filter(user=request.user)
        avg = sessions.aggregate(a=Avg("confidence"))["a"]
        practiced_ids = set(sessions.values_list("question_id", flat=True))
        questions = QuestionSerializer(_user_questions(request.user), many=True).data
        for q in questions:
            q["practiced"] = q["id"] in practiced_ids
        return Response({
            "questions": questions,
            "practiced": sessions.count(),
            "average_confidence": round(avg, 1) if avg is not None else None,
            "by_category": list(
                sessions.values("question__category")
                .annotate(count=Count("id")).order_by("question__category")),
        })


class SkillQuestionsView(APIView):
    """Questions whose category equals one of the user's tracked skill names."""
    def get(self, request):
        names = list(UserSkill.objects.filter(user=request.user).values_list("skill__name", flat=True))
        qs = InterviewQuestion.objects.filter(
            category__in=names, project__isnull=True).order_by("difficulty", "created_at")
        return Response({"skills": names, "questions": QuestionSerializer(qs, many=True).data})


class ProjectQuestionsView(APIView):
    def get(self, request):
        qs = (InterviewQuestion.objects.filter(project__user=request.user)
              .select_related("project").order_by("difficulty", "created_at"))
        data = QuestionSerializer(qs, many=True).data
        for row, obj in zip(data, qs):
            row["project"] = obj.project.name
        return Response({"questions": data})


class InterviewProgressView(APIView):
    def get(self, request):
        sessions = (InterviewSession.objects.filter(user=request.user)
                    .select_related("question").order_by("-practiced_at"))
        avg = sessions.aggregate(a=Avg("confidence"))["a"]
        return Response({
            "practiced": sessions.count(),
            "average_confidence": round(avg, 1) if avg is not None else None,
            "by_category": list(sessions.values("question__category")
                                .annotate(count=Count("id")).order_by("question__category")),
            "by_difficulty": list(sessions.values("question__difficulty")
                                  .annotate(count=Count("id")).order_by("question__difficulty")),
            "sessions": [{"id": x.id, "question": x.question.question,
                          "category": x.question.category, "difficulty": x.question.difficulty,
                          "confidence": x.confidence, "notes": x.notes,
                          "practiced_at": x.practiced_at} for x in sessions],
        })


class PracticeView(APIView):
    def post(self, request, pk):
        q = get_object_or_404(InterviewQuestion, pk=pk)
        if q.project_id and q.project.user_id != request.user.id:
            return Response(status=status.HTTP_404_NOT_FOUND)
        try:
            confidence = int(request.data.get("confidence"))
        except (TypeError, ValueError):
            confidence = 0
        if not 1 <= confidence <= 5:
            return Response({"confidence": ["Choose 1 to 5."]}, status=400)
        InterviewSession.objects.create(
            user=request.user, question=q, confidence=confidence,
            notes=str(request.data.get("notes", "")).strip())
        return Response({"saved": True}, status=status.HTTP_201_CREATED)


# -------------------------------------------------------------- resume
class ResumeView(APIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def _payload(self, user):
        resume = Resume.objects.filter(user=user).first()
        if not resume:
            return {"uploaded": False}
        tracked = set(UserSkill.objects.filter(user=user).values_list("skill_id", flat=True))
        return {
            "uploaded": True,
            "filename": resume.original_filename,
            "uploaded_at": resume.updated_at,
            "text_extracted": bool(resume.extracted_text),
            "detected_skills": SkillSerializer(resume.detected_skills.all(), many=True).data,
            "suggested_skills": [s.id for s in resume.detected_skills.all() if s.id not in tracked],
            "project_blocks": resume.parse_project_blocks() if resume.projects_text else [],
        }

    def get(self, request):
        return Response(self._payload(request.user))

    def post(self, request):
        f = request.FILES.get("file")
        if not f:
            return Response({"file": ["Please choose a file."]}, status=400)
        if not f.name.lower().endswith(tuple(ALLOWED_EXTENSIONS)):
            return Response({"file": ["Only PDF or DOCX files are allowed."]}, status=400)
        resume = Resume.objects.filter(user=request.user).first() or Resume(user=request.user)
        resume.file, resume.original_filename = f, f.name
        resume.save()
        text = resume.extract_text()
        resume.extracted_text = text
        resume.projects_text = resume.parse_projects_text() if text else ""
        resume.save()
        added = 0
        if text:
            resume.detected_skills.set(resume.parse_matched_skills())
            added = len(_auto_add_projects(request.user, resume.parse_project_blocks()))
        else:
            resume.detected_skills.clear()      # never guess: nothing extracted
        return Response({**self._payload(request.user), "projects_added": added},
                        status=status.HTTP_201_CREATED)
