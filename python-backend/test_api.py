import requests
import json

# Проверяем что возвращает API
TOKEN = ""  # Нужен токен авторизации

# Сначала логинимся
login_resp = requests.post('http://localhost:8081/api/auth/login', json={
    'email': '',
    'password': ''
})
print(f'Login: {login_resp.status_code}')
print(login_resp.text[:500])
