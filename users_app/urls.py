from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('profile/<int:user_id>/', views.get_profile, name='get_profile'),
    path('admin/stats/', views.admin_stats, name='admin_stats'),
    path('admin/users/', views.admin_users, name='admin_users'),
    path('admin/users/<int:target_user_id>/', views.admin_user_detail, name='admin_user_detail'),
    path('admin/users/<int:target_user_id>/block/', views.admin_block_user, name='admin_block_user'),
    path('admin/locations/', views.admin_locations, name='admin_locations'),
    path('admin/locations/add/', views.admin_add_location, name='admin_add_location'),
    path('admin/locations/<int:location_id>/edit/', views.admin_edit_location, name='admin_edit_location'),
    path('admin/locations/<int:location_id>/delete/', views.admin_delete_location, name='admin_delete_location'),
]
