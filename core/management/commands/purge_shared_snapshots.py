from django.core.management.base import BaseCommand
from django.utils import timezone
from core.models import SharedSnapshot


class Command(BaseCommand):
    help = "Delete expired public snapshots (run daily in production)."

    def handle(self, *args, **options):
        count, _ = SharedSnapshot.objects.filter(expires_at__lte=timezone.now()).delete()
        self.stdout.write(f"Deleted {count} expired snapshots")
