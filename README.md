# new 
>> app/views.py
def registration_detail(request, registration_id):
def admin_scanner_action(request, registration_id):
>> app/urls.py
    path('biz-admin/registrations/<int:registration_id>/',views.registration_detail,name='registration_detail'),
    path(
    'biz-admin/registrations/<int:registration_id>/scanner-action/',
    views.admin_scanner_action,
    name='admin_scanner_action'
),

 # templates/registrations.html
* new add templates
# templates/registration_detail.html



>> app/views.py
>> app/urls.py

>> bizcon/settings.py
>> urls.py

>>checkin/views.py

* templates/checkin/home.html
* templates/checkin/result.html
* templates/dashboard.html
* templates/filtering.html
* templates/registrations.html
* templates/scanner_management.html

# new added section

* created a new app name food
>>food/views.py
create urls.py
>>food/urls.py

create a new folder in templates // food
* home.html
* login.html
