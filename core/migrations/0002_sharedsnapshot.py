from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]
    operations = [migrations.CreateModel(
        name="SharedSnapshot",
        fields=[
            ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
            ("token", models.CharField(max_length=48, unique=True)),
            ("delete_token", models.CharField(max_length=64)),
            ("tool_slug", models.SlugField(max_length=200)),
            ("payload", models.JSONField()),
            ("created_at", models.DateTimeField(auto_now_add=True)),
            ("expires_at", models.DateTimeField(db_index=True)),
        ],
    )]
