from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from .models import User, Favorite, Comment
from locations.models import Location, LocationPage
from django.db.models import Count
import json


@csrf_exempt
@require_http_methods(["POST"])
def register(request):
    try:
        data = json.loads(request.body)
        email = data.get('email', '').strip()
        nickname = data.get('nickname', '').strip()
        password = data.get('password', '').strip()
        
        if not email or not nickname or not password:
            return JsonResponse({'error': 'All fields are required'}, status=400)
        
        if User.objects.filter(email=email).exists():
            return JsonResponse({'error': 'Email already exists'}, status=400)
        
        if User.objects.filter(nickname=nickname).exists():
            return JsonResponse({'error': 'Nickname already exists'}, status=400)
        
        user = User.objects.create(
            email=email,
            nickname=nickname,
            password=password
        )
        
        return JsonResponse({
            'success': True,
            'user': {
                'id': user.id,
                'email': user.email,
                'nickname': user.nickname,
                'is_admin': user.is_admin
            }
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def login(request):
    try:
        data = json.loads(request.body)
        nickname = data.get('nickname', '').strip()
        password = data.get('password', '').strip()
        
        if not nickname or not password:
            return JsonResponse({'error': 'Nickname and password required'}, status=400)
        
        user = User.objects.get(nickname=nickname, password=password)
        
        if user.is_blocked:
            return JsonResponse({'error': 'Account is blocked'}, status=403)
        
        return JsonResponse({
            'success': True,
            'user': {
                'id': user.id,
                'email': user.email,
                'nickname': user.nickname,
                'is_admin': user.is_admin
            }
        })
    except User.DoesNotExist:
        return JsonResponse({'error': 'Invalid credentials'}, status=401)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@require_http_methods(["GET"])
def get_profile(request, user_id):
    try:
        user = User.objects.get(id=user_id)
        
        if user.is_blocked:
            return JsonResponse({'error': 'Account is blocked'}, status=403)
        
        favorites = Favorite.objects.filter(user=user).select_related('location')
        
        data = {
            'id': user.id,
            'email': user.email,
            'nickname': user.nickname,
            'is_admin': user.is_admin,
            'created_at': user.created_at.isoformat(),
            'favorites': [{
                'id': f.location.id,
                'name': f.location.name,
                'text': f.location.text[:200],
                'district': f.location.district
            } for f in favorites]
        }
        
        return JsonResponse(data)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)


@require_http_methods(["GET"])
def admin_stats(request):
    user_id = request.GET.get('user_id')
    try:
        user = User.objects.get(id=user_id, is_admin=True)
        
        stats = {
            'total_users': User.objects.filter(is_admin=False).count(),
            'total_locations': Location.objects.count(),
            'total_comments': Comment.objects.count(),
            'total_favorites': Favorite.objects.count(),
            'blocked_users': User.objects.filter(is_blocked=True).count()
        }
        
        return JsonResponse(stats)
    except User.DoesNotExist:
        return JsonResponse({'error': 'Unauthorized'}, status=403)


@require_http_methods(["GET"])
def admin_users(request):
    user_id = request.GET.get('user_id')
    try:
        user = User.objects.get(id=user_id, is_admin=True)
        
        users = User.objects.filter(is_admin=False).annotate(
            favorites_count=Count('favorites'),
            comments_count=Count('comments')
        )
        
        data = [{
            'id': u.id,
            'email': u.email,
            'nickname': u.nickname,
            'is_blocked': u.is_blocked,
            'created_at': u.created_at.isoformat(),
            'favorites_count': u.favorites_count,
            'comments_count': u.comments_count
        } for u in users]
        
        return JsonResponse({'users': data})
    except User.DoesNotExist:
        return JsonResponse({'error': 'Unauthorized'}, status=403)


@require_http_methods(["GET"])
def admin_user_detail(request, target_user_id):
    user_id = request.GET.get('user_id')
    try:
        admin = User.objects.get(id=user_id, is_admin=True)
        target_user = User.objects.get(id=target_user_id)
        
        favorites = Favorite.objects.filter(user=target_user).select_related('location')
        comments = Comment.objects.filter(user=target_user).select_related('location')
        
        data = {
            'id': target_user.id,
            'email': target_user.email,
            'nickname': target_user.nickname,
            'is_blocked': target_user.is_blocked,
            'created_at': target_user.created_at.isoformat(),
            'favorites': [{
                'id': f.location.id,
                'name': f.location.name,
                'created_at': f.created_at.isoformat()
            } for f in favorites],

            'comments': [{
                'id': c.id,
                'location_name': c.location.name,
                'text': c.text,
                'created_at': c.created_at.isoformat()
            } for c in comments]
        }

        return JsonResponse(data)
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)


@csrf_exempt
@require_http_methods(["POST"])
def admin_block_user(request, target_user_id):
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        
        admin = User.objects.get(id=user_id, is_admin=True)
        target_user = User.objects.get(id=target_user_id, is_admin=False)
        
        target_user.is_blocked = not target_user.is_blocked
        target_user.save()
        
        return JsonResponse({
            'success': True,
            'is_blocked': target_user.is_blocked
        })
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)


@require_http_methods(["GET"])
def admin_locations(request):
    user_id = request.GET.get('user_id')
    query = request.GET.get('q', '').strip()

    try:
        admin = User.objects.get(id=user_id, is_admin=True)

        locations = Location.objects.all()

        if query:
            locations = locations.filter(name__istartswith=query)

        data = [{
            'id': loc.id,
            'name': loc.name,
            'text': loc.text[:100],
            'district': loc.district
        } for loc in locations]

        return JsonResponse({'locations': data})

    except User.DoesNotExist:
        return JsonResponse({'error': 'Unauthorized'}, status=403)


@csrf_exempt
@require_http_methods(["POST"])
def admin_add_location(request):
    try:
        data = json.loads(request.body)

        admin = User.objects.get(
            id=data['user_id'],
            is_admin=True
        )

        location = Location.objects.create(
            name=data['name'],
            text=data['text'],
            district=data.get('district', '')
        )

        pages_map = {}

        for f in data.get('fragments', []):
            page = f['page']
            bbox = f['bbox']

            if page not in pages_map:
                pages_map[page] = LocationPage.objects.create(
                    location=location,
                    page=page
                )

            pages_map[page].bboxes = (
                pages_map[page].bboxes or []
            ) + [bbox]

            pages_map[page].save()

        return JsonResponse({'success': True, 'id': location.id})

    except User.DoesNotExist:
        return JsonResponse({'error': 'Unauthorized'}, status=403)


@csrf_exempt
@require_http_methods(["PUT"])
def admin_edit_location(request, location_id):
    try:
        data = json.loads(request.body)

        admin = User.objects.get(
            id=data['user_id'],
            is_admin=True
        )

        location = Location.objects.get(id=location_id)

        location.name = data['name']
        location.text = data['text']
        location.district = data['district']
        location.save()

        location.pages.all().delete()

        pages_map = {}

        for f in data.get('fragments', []):
            page = f['page']
            bbox = f['bbox']

            if page not in pages_map:
                pages_map[page] = LocationPage.objects.create(
                    location=location,
                    page=page
                )

            pages_map[page].bboxes = (
                pages_map[page].bboxes or []
            ) + [bbox]

            pages_map[page].save()

        return JsonResponse({'success': True})

    except User.DoesNotExist:
        return JsonResponse({'error': 'Unauthorized'}, status=403)

    except Location.DoesNotExist:
        return JsonResponse({'error': 'Location not found'}, status=404)


@csrf_exempt
@require_http_methods(["DELETE"])
def admin_delete_location(request, location_id):
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        
        admin = User.objects.get(id=user_id, is_admin=True)
        location = Location.objects.get(id=location_id)
        location.delete()
        
        return JsonResponse({'success': True})
    except (User.DoesNotExist, Location.DoesNotExist):
        return JsonResponse({'error': 'Not found'}, status=404)
