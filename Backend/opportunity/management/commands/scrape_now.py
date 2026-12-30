from django.core.management.base import BaseCommand
from django.utils import timezone

class Command(BaseCommand):
    help = "Run scholarship scrapers immediately and clean up expired opportunities"

    def add_arguments(self, parser):
        parser.add_argument(
            "--cleanup-only",
            action="store_true",
            help="Only delete expired opportunities, skip scraping",
        )
        parser.add_argument(
            "--source",
            type=str,
            default=None,
            help="Run a single scraper by name (e.g. chevening, fulbright, erasmus)",
        )
        parser.add_argument(
            "--no-cleanup",
            action="store_true",
            help="Skip deleting expired opportunities",
        )

    def handle(self, *args, **options):
        from opportunity.scrapers import (
            run_all_scrapers,
            delete_expired_opportunities,
            SCRAPERS,
        )

        self.stdout.write(self.style.MIGRATE_HEADING(
            f"\n{'─'*55}\n  ScholarFind Scraper  —  {timezone.now():%Y-%m-%d %H:%M} UTC\n{'─'*55}"
        ))
        if not options["no_cleanup"]:
            self.stdout.write("  Removing expired opportunities…")
            deleted = delete_expired_opportunities()
            self.stdout.write(self.style.SUCCESS(f"  ✓ {deleted} expired entries removed"))

        if options["cleanup_only"]:
            self.stdout.write(self.style.SUCCESS("\nDone.\n"))
            return

        source = options.get("source")

        if source:
            match = None
            for name, fn in SCRAPERS:
                if source.lower() in name.lower():
                    match = (name, fn)
                    break
            if not match:
                available = ", ".join(n for n, _ in SCRAPERS)
                self.stderr.write(
                    self.style.ERROR(
                        f"  Source '{source}' not found.\n  Available: {available}"
                    )
                )
                return

            name, fn = match
            self.stdout.write(f"  Running: {name}…")
            try:
                count = fn()
                self.stdout.write(self.style.SUCCESS(f"  ✓ {name}: {count} new saved"))
            except Exception as exc:
                self.stderr.write(self.style.ERROR(f"  ✗ {name} failed: {exc}"))

        else:
            self.stdout.write("  Running all scrapers…\n")
            summary = run_all_scrapers()

            # Print a nice results table
            self.stdout.write(f"\n{'─'*40}")
            self.stdout.write(f"  {'Portal':<28} New")
            self.stdout.write(f"{'─'*40}")
            for name, count in summary["results"].items():
                marker = self.style.SUCCESS("✓") if count else " "
                self.stdout.write(f"  {marker} {name:<26} {count}")

            if summary["errors"]:
                self.stdout.write(f"\n  Errors:")
                for name, err in summary["errors"].items():
                    self.stdout.write(self.style.ERROR(f"  ✗ {name}: {err}"))

            self.stdout.write(f"{'─'*40}")
            self.stdout.write(self.style.SUCCESS(
                f"  Total new opportunities: {summary['total_new']}\n"
            ))