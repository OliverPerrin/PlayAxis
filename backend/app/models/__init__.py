"""Every table, imported here so one import registers the full schema."""

from app.models.club import Club, ClubMember
from app.models.community import CommunityComment, CommunityLike, CommunityPost
from app.models.goal import Goal
from app.models.provider import DiscoveryCache, ProviderUsage
from app.models.session import SessionAttendee, SessionEvent
from app.models.user import Interest, User, user_interest
from app.models.workout import Workout

__all__ = [
    "Club",
    "ClubMember",
    "CommunityComment",
    "CommunityLike",
    "CommunityPost",
    "DiscoveryCache",
    "Goal",
    "Interest",
    "ProviderUsage",
    "SessionAttendee",
    "SessionEvent",
    "User",
    "Workout",
    "user_interest",
]
