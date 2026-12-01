from django.urls import path

from . import views as v

app_name = "api"

urlpatterns = [
    # auth
    path("auth/csrf/", v.CsrfView.as_view()),
    path("auth/register/", v.RegisterView.as_view()),
    path("auth/login/", v.LoginView.as_view()),
    path("auth/logout/", v.LogoutView.as_view()),
    path("auth/me/", v.MeView.as_view()),
    path("roles/", v.RoleListView.as_view()),
    path("dashboard/", v.DashboardView.as_view()),
    # skills
    path("skills/catalog/", v.SkillCatalogView.as_view()),
    path("skills/", v.UserSkillListView.as_view()),
    path("skills/<int:pk>/", v.UserSkillDetailView.as_view()),
    # projects
    path("projects/", v.ProjectListView.as_view()),
    path("projects/<int:pk>/", v.ProjectDetailView.as_view()),
    # jobs, match, readiness, roadmap
    path("jobs/", v.JobListView.as_view()),
    path("jobs/<int:pk>/", v.JobDetailView.as_view()),
    path("jobs/<int:pk>/reanalyze/", v.JobReanalyzeView.as_view()),
    path("jobs/<int:pk>/match/", v.JobMatchView.as_view()),
    path("jobs/<int:pk>/readiness/", v.ReadinessView.as_view()),
    path("jobs/<int:pk>/roadmap/", v.RoadmapView.as_view()),
    path("goals/<int:pk>/", v.GoalDetailView.as_view()),
    # interviews
    path("interviews/", v.InterviewHomeView.as_view()),
    path("interviews/skills/", v.SkillQuestionsView.as_view()),
    path("interviews/projects/", v.ProjectQuestionsView.as_view()),
    path("interviews/progress/", v.InterviewProgressView.as_view()),
    path("interviews/<int:pk>/practice/", v.PracticeView.as_view()),
    # resume
    path("resume/", v.ResumeView.as_view()),
]
