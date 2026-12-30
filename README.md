# Project Manager

Система управления проектами: список с поиском и фильтрами, страница проекта с вкладками, отчёты и админка. Доступ зависит от роли пользователя.

Стек: React 19, Redux Toolkit, React Router 7, Vite.

## Запуск

```
npm install
npm run dev      # http://localhost:5175
npm test
```

API запускается вместе с Vite, отдельный сервер не нужен. Данные хранятся в памяти и сбрасываются при перезапуске.

## Аккаунты

| Роль | Логин | Пароль |
|---|---|---|
| Administrator | admin | admin123 |
| Manager | manager | manager123 |
| Regular User | user | user123 |

## Структура

```
server/         API: авторизация, проверка прав, данные
src/api         fetch-клиент
src/auth        права ролей и guards
src/store       Redux slices и thunks
src/routes.jsx  все маршруты
src/pages       страницы
tests/          тесты API, стора и приложения
```

## Документация

- [Технический отчёт](REPORT.md)
- [Роли и права](docs/ROLES.md)
- [Схема маршрутов](docs/routing.png)
