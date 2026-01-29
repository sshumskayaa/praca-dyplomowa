from django.db import models


# locations/models.py
class Location(models.Model):
    name = models.CharField(max_length=255)
    district = models.CharField(max_length=255, blank=True, null=True)
    target = models.CharField(max_length=255, blank=True)
    text = models.TextField()

    def __str__(self):
        return self.name


class LocationPage(models.Model):
    location = models.ForeignKey(
        Location,
        on_delete=models.CASCADE,
        related_name="pages"
    )
    page = models.IntegerField()
    bboxes = models.JSONField(blank=True, null=True)

