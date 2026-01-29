from django.core.management.base import BaseCommand
from locations.models import Location
from users_app.models import User
import json
import os

class Command(BaseCommand):
    help = 'Initialize database with locations data and admin user'

    def handle(self, *args, **options):
        if Location.objects.exists():
            self.stdout.write(self.style.WARNING('Database already initialized'))
            return

        json_file = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'django_project', 'data.json')
        
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        for item in data:
            Location.objects.create(
                name=item['name'],
                text=item['text'],
                district=item['district']
            )

        if not User.objects.filter(is_admin=True).exists():
            User.objects.create(
                email='admin@shumskaya.com',
                nickname='admin',
                password='admin123',
                is_admin=True
            )
            self.stdout.write(self.style.SUCCESS('Admin user created: admin/admin123'))

        self.stdout.write(self.style.SUCCESS(f'Successfully loaded {len(data)} locations'))
