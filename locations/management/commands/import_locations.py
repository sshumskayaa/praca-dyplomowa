import json
from locations.models import Location, LocationPage

with open("index.json", encoding="utf-8") as f:
    data = json.load(f)

for item in data:
    if item["name"] is None:
        continue
    loc = Location.objects.create(
        name=item["name"],
        district=item.get("district", ""),
        target=item.get("target", ""),
        text=item.get("text", ""),
    )

    for l in item["locations"]:
        LocationPage.objects.create(
            location=loc,
            page=l["page"],
            bboxes=l.get("bboxes")
        )
