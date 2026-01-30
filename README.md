# סקרים בזמן אמת | Real-time Poll App

אפליקציית סקרים אינטראקטיבית בסגנון Mentimeter, מאפשרת ליצור שאלות, לשלוח למשתתפים ולראות תוצאות בזמן אמת.

![Poll App](https://img.shields.io/badge/status-ready-green)

## תכונות

- ✅ יצירת שאלות ריבוי ברירה
- ✅ קוד הצטרפות קצר וקל לשיתוף
- ✅ QR Code להצטרפות מהירה
- ✅ תוצאות בזמן אמת עם גרפים
- ✅ תצוגת עוגה (Donut Chart) אינטראקטיבית
- ✅ טבלת סיכום
- ✅ ממשק בעברית (RTL)
- ✅ עיצוב מודרני כהה

## התקנה והפעלה

### דרישות מקדימות
- Node.js (גרסה 16 ומעלה)
- npm

### התקנה

```bash
# התקנת כל התלויות
npm run install:all
```

### הפעלה בסביבת פיתוח

```bash
# הפעלת השרת והלקוח יחד
npm run dev
```

או להפעלה נפרדת:

```bash
# הפעלת השרת בלבד (פורט 3001)
npm run server

# הפעלת הלקוח בלבד (פורט 3000)
npm run client
```

## שימוש

### למציג (Presenter)

1. היכנס לעמוד הראשי `http://localhost:3000`
2. לחץ על "צור סקר חדש"
3. תקבל קוד ייחודי ו-QR Code לשיתוף
4. צור שאלות בצד ימין
5. לחץ על שאלה כדי להפעיל אותה
6. צפה בתוצאות בזמן אמת

### למשתתף (Participant)

1. סרוק את ה-QR Code או היכנס לקישור
2. הזן את הקוד אם נדרש
3. המתן לשאלה
4. בחר תשובה
5. צפה באישור הקליטה

## מבנה הפרויקט

```
realtime-poll-app/
├── client/                 # React Frontend
│   ├── public/
│   └── src/
│       ├── components/     # רכיבים משותפים
│       │   └── DonutChart.js
│       ├── pages/          # דפי האפליקציה
│       │   ├── Home.js
│       │   ├── Presenter.js
│       │   ├── Participant.js
│       │   └── Results.js
│       ├── App.js
│       └── App.css
├── server/                 # Node.js Backend
│   └── index.js           # Express + Socket.io
└── package.json
```

## טכנולוגיות

- **Frontend**: React, React Router, Socket.io Client, QRCode.react
- **Backend**: Node.js, Express, Socket.io
- **Styling**: CSS3 with CSS Variables

## API

### REST Endpoints

| Method | Endpoint | תיאור |
|--------|----------|--------|
| POST | `/api/sessions` | יצירת סשן חדש |
| GET | `/api/sessions/:code` | קבלת מידע על סשן |
| POST | `/api/sessions/:code/polls` | יצירת שאלה חדשה |
| GET | `/api/polls/:pollId` | קבלת מידע על שאלה |

### Socket Events

#### מהמציג
- `presenter:join` - הצטרפות כמציג
- `poll:activate` - הפעלת שאלה
- `poll:create` - יצירת שאלה
- `poll:close` - סגירת שאלה

#### מהמשתתף
- `participant:join` - הצטרפות לסשן
- `poll:vote` - שליחת הצבעה

#### מהשרת
- `poll:active` - שאלה פעילה
- `poll:updated` - עדכון תוצאות
- `vote:confirmed` - אישור הצבעה

## רישיון

MIT
