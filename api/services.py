"""
Shared business logic for the REST API.

Everything here reuses the existing SkillForge rules
(jobs.views._evaluate_skill_match, the readiness weights, the roadmap
step templates) so the React UI and the classic Django templates always
agree on the numbers. Nothing is invented: missing data stays missing.
"""
from django.db.models import Avg

from interviews.models import InterviewSession
from projects.models import Project
from resume.models import Resume

LEVEL_SCORES = {"Beginner": 30, "Intermediate": 60, "Advanced": 90}

# ---------------------------------------------------------------
# Logic moved here from the old Django-template views (now removed),
# unchanged, so the REST API is the single source of truth.
# ---------------------------------------------------------------
from skills.models import Skill, UserSkill

ALLOWED_EXTENSIONS = [".pdf", ".docx"]


def _evaluate_skill_match(user, skill):

    # -----------------------------------------
    # 1. Check user's tracked skill
    # -----------------------------------------

    user_skill = UserSkill.objects.filter(
        user=user,
        skill=skill,
    ).first()

    if user_skill:

        if user_skill.level in [
            "Intermediate",
            "Advanced",
        ]:
            status = "Matched"

        elif user_skill.level == "Beginner":
            status = "Partial"

        else:
            status = "Missing"

    else:
        status = "Missing"


    # -----------------------------------------
    # 2. Check resume
    # -----------------------------------------

    resume = Resume.objects.filter(
        user=user
    ).first()

    in_resume = False

    if resume:
        in_resume = resume.detected_skills.filter(
            id=skill.id
        ).exists()


    # -----------------------------------------
    # 3. Check projects
    # -----------------------------------------

    demonstrating_projects = Project.objects.filter(
        user=user,
        skills=skill,
    ).distinct()


    # -----------------------------------------
    # 4. Create suggestion
    # -----------------------------------------

    suggestion = None

    if status == "Missing":

        existing_projects = Project.objects.filter(
            user=user
        ).exclude(
            skills=skill
        )

        if existing_projects.exists():

            closest_project = existing_projects.order_by(
                "-created_at"
            ).first()

            suggestion = (
                f'Consider adding {skill.name} functionality '
                f'to "{closest_project.name}" to practice this requirement.'
            )

        else:

            suggestion = (
                f"Consider starting a small project "
                f"to practice {skill.name}."
            )


    # -----------------------------------------
    # 5. Return complete match information
    # -----------------------------------------

    return {
        "skill": skill,
        "status": status,
        "user_skill": user_skill,
        "in_resume": in_resume,
        "projects": demonstrating_projects,
        "suggestion": suggestion,
    }


def _generic_steps(skill_name):
    return [
        ("Learn", f"Learn {skill_name} fundamentals", f"Study the core concepts of {skill_name}."),
        ("Practice", f"Practice {skill_name} with small exercises", f"Complete short hands-on exercises using {skill_name}."),
        ("Project", f"Build a mini project using {skill_name}", f"Apply {skill_name} in a small project or an existing one."),
    ]


def _match_skills_in_text(text):
    text_lower = text.lower()
    matched = []
    for skill in Skill.objects.all():
        if skill.name.lower() in text_lower:
            matched.append(skill)
    return matched


def _auto_add_projects(user, project_blocks):
    added = []
    for block in project_blocks:
        title = block["title"].strip()
        if not title:
            continue

        if Project.objects.filter(user=user, name__iexact=title).exists():
            continue

        project = Project.objects.create(
            user=user,
            name=title,
            description=block["description"],
            technologies=block["technologies"],
            imported_from_resume=True,
        )

        matched_skills = _match_skills_in_text(
            block["technologies"] + " " + block["description"]
        )
        if matched_skills:
            project.skills.set(matched_skills)

        added.append(project)

    return added


def match_payload(user, job):
    """Required/preferred skill matches for one job, as plain dicts."""
    def one(job_skill):
        r = _evaluate_skill_match(user, job_skill.skill)
        us = r["user_skill"]
        return {
            "skill_id": job_skill.skill.id,
            "skill": job_skill.skill.name,
            "category": job_skill.skill.category,
            "requirement": job_skill.requirement_type,
            "status": r["status"].upper(),          # MATCHED / PARTIAL / MISSING
            "level": us.level if us else None,
            "score": us.score if us else None,
            "in_resume": r["in_resume"],
            "projects": [p.name for p in r["projects"]],
            "suggestion": r["suggestion"],
        }

    items = [one(js) for js in job.job_skills.select_related("skill")]
    req = [i for i in items if i["requirement"] == "Required"]
    pre = [i for i in items if i["requirement"] == "Preferred"]
    count = lambda rows, s: sum(1 for r in rows if r["status"] == s)
    return {
        "required": req,
        "preferred": pre,
        "summary": {
            "matched": count(req, "MATCHED"),
            "partial": count(req, "PARTIAL"),
            "missing": count(req, "MISSING"),
            "total_required": len(req),
        },
    }


def compute_readiness(user, job):
    """
    Same formula as readiness.views.readiness_detail, returned as data.
    total = skill*0.35 + project*0.25 + interview*0.20 + portfolio*0.20
    """
    m = match_payload(user, job)
    s = m["summary"]
    total_required = s["total_required"]
    required_ids = [r["skill_id"] for r in m["required"]]

    skill_score = (
        round((s["matched"] + 0.5 * s["partial"]) / total_required * 100, 1)
        if total_required else 0
    )

    covered = set()
    projects = Project.objects.filter(
        user=user, skills__id__in=required_ids
    ).distinct()
    for p in projects:
        covered.update(
            p.skills.filter(id__in=required_ids).values_list("id", flat=True)
        )
    project_score = (
        round(len(covered) / total_required * 100, 1) if total_required else 0
    )

    sessions = InterviewSession.objects.filter(user=user)
    avg = sessions.aggregate(a=Avg("confidence"))["a"]
    avg = round(avg, 1) if avg is not None else 0
    interview_score = round(avg / 5 * 100, 1) if avg else 0

    resume = Resume.objects.filter(user=user).first()
    portfolio_score = 0
    if resume and total_required:
        in_resume = set(resume.detected_skills.values_list("id", flat=True))
        portfolio_score = round(
            sum(1 for i in required_ids if i in in_resume) / total_required * 100, 1
        )

    total = round(
        skill_score * 0.35 + project_score * 0.25
        + interview_score * 0.20 + portfolio_score * 0.20, 1
    )
    return {
        "skill_score": skill_score,
        "project_score": project_score,
        "interview_score": interview_score,
        "portfolio_score": portfolio_score,
        "total_score": total,
        "weights": {"skill": 0.35, "project": 0.25, "interview": 0.20, "portfolio": 0.20},
        "counts": {**s, "interview_sessions": sessions.count(),
                   "average_confidence": avg,
                   "projects_covering_required": projects.count()},
        "projects_missing_coverage": total_required - len(covered),
    }
