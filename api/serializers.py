from django.contrib.auth.models import User
from rest_framework import serializers

from accounts.models import TargetRole
from interviews.models import InterviewQuestion
from jobs.models import JobAnalysis
from projects.models import Project
from roadmap.models import Goal
from skills.models import Skill, UserSkill


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True)
    password = serializers.CharField(min_length=8, write_only=True)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already exists.")
        return value


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField()


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ["id", "name", "category", "description"]


class UserSkillSerializer(serializers.ModelSerializer):
    skill = SkillSerializer(read_only=True)

    class Meta:
        model = UserSkill
        fields = ["id", "skill", "level", "score", "updated_at"]


class UserSkillWriteSerializer(serializers.Serializer):
    skill = serializers.PrimaryKeyRelatedField(queryset=Skill.objects.all())
    level = serializers.ChoiceField(choices=[c[0] for c in UserSkill.LEVEL_CHOICES])


class ProjectSerializer(serializers.ModelSerializer):
    skills = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Skill.objects.all(), required=False
    )
    skill_names = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "name", "description", "technologies", "github_url",
            "live_url", "status", "skills", "skill_names", "start_date",
            "end_date", "imported_from_resume", "created_at", "updated_at",
        ]
        read_only_fields = ["imported_from_resume", "created_at", "updated_at"]

    def get_skill_names(self, obj):
        return [s.name for s in obj.skills.all()]


class JobSerializer(serializers.ModelSerializer):
    required_count = serializers.SerializerMethodField()
    preferred_count = serializers.SerializerMethodField()

    class Meta:
        model = JobAnalysis
        fields = ["id", "job_title", "raw_description", "created_at",
                  "required_count", "preferred_count"]
        read_only_fields = ["created_at"]

    def get_required_count(self, obj):
        return obj.job_skills.filter(requirement_type="Required").count()

    def get_preferred_count(self, obj):
        return obj.job_skills.filter(requirement_type="Preferred").count()


class GoalSerializer(serializers.ModelSerializer):
    skill_name = serializers.CharField(source="skill.name", default="General", read_only=True)

    class Meta:
        model = Goal
        fields = ["id", "title", "description", "status", "priority", "phase",
                  "order", "skill", "skill_name", "due_date"]
        read_only_fields = ["title", "description", "priority", "phase",
                            "order", "skill", "due_date"]


class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewQuestion
        fields = ["id", "question", "category", "difficulty", "explanation"]


class TargetRoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = TargetRole
        fields = ["id", "name", "description"]
