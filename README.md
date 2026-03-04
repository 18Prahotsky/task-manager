# Менеджер задач — Инструкция по установке

Приложение с синхронизацией через Google-аккаунт.  
Работает на телефоне и компьютере. Данные обновляются в реальном времени.

---

## Шаг 1. Создать проект в Firebase (бесплатно)

1. Откройте **https://console.firebase.google.com**
2. Нажмите **«Создать проект»** (Create a project)
3. Введите название (например, `my-tasks`) → Далее → Создать
4. Подождите создания проекта → Продолжить

### Включить Google-авторизацию:
5. В левом меню: **Build → Authentication → Get started**
6. Вкладка **Sign-in method** → нажмите **Google** → Enable → выберите email → Save

### Создать базу данных:
7. В левом меню: **Build → Firestore Database → Create database**
8. Выберите **Start in test mode** → регион `eur3 (Europe)` → Create
9. ⚠️ Позже в разделе **Rules** замените правила на:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### Получить конфигурацию:
10. Настройки проекта (шестерёнка) → **General** → прокрутите вниз
11. Нажмите **</>** (Web app) → введите имя → **Register app**
12. Скопируйте объект `firebaseConfig`

---

## Шаг 2. Вставить конфигурацию

Откройте файл `src/firebase.js` и замените плейсхолдеры вашими данными:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "my-tasks-xxxxx.firebaseapp.com",
  projectId: "my-tasks-xxxxx",
  storageBucket: "my-tasks-xxxxx.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456",
};
```

---

## Шаг 3. Развернуть на Vercel (бесплатно)

### Вариант A — через GitHub (рекомендуется):

1. Залейте проект на GitHub:
   ```bash
   cd task-manager
   git init
   git add .
   git commit -m "initial commit"
   git remote add origin https://github.com/ВАШ_АККАУНТ/task-manager.git
   git push -u origin main
   ```

2. Откройте **https://vercel.com** → Sign up с GitHub
3. **Add New → Project** → выберите репозиторий `task-manager`
4. Framework: **Vite** (определится автоматически)
5. Нажмите **Deploy** — через 1-2 минуты сайт будет готов
6. Получите ссылку вида `https://task-manager-xxx.vercel.app`

### Вариант B — через CLI:

```bash
npm install -g vercel
cd task-manager
npm install
vercel
```

Следуйте инструкциям в терминале.

---

## Шаг 4. Добавить домен в Firebase

1. Вернитесь в **Firebase Console → Authentication → Settings**
2. Вкладка **Authorized domains**
3. Нажмите **Add domain** → вставьте ваш Vercel-домен  
   (например, `task-manager-xxx.vercel.app`)

---

## Готово!

Теперь вы можете:
- Открыть сайт на компьютере и телефоне
- Войти через один Google-аккаунт
- Задачи синхронизируются мгновенно между устройствами
- На iPhone: Safari → Поделиться → «На экран Домой» — будет как приложение

---

## Структура проекта

```
task-manager/
├── index.html          — HTML-шаблон + PWA-мета
├── package.json        — зависимости
├── vite.config.js      — конфигурация сборки
├── public/
│   └── manifest.json   — PWA-манифест
└── src/
    ├── main.jsx        — точка входа React
    ├── firebase.js     — конфигурация Firebase ← ВАШИ ДАННЫЕ СЮДА
    └── App.jsx         — основной компонент приложения
```

## Локальная разработка

```bash
cd task-manager
npm install
npm run dev
```

Откроется на `http://localhost:5173`
