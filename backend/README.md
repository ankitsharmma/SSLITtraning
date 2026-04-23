# Course Platform - MongoDB + Express.js Backend

## Setup Instructions

### 1. Prerequisites
- Node.js v18+ installed
- MongoDB installed locally or MongoDB Atlas account

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment
```bash
cp .env.example .env
```
Edit `.env` and set your MongoDB URI:
```
MONGODB_URI=mongodb://localhost:27017/course_platform
# OR for MongoDB Atlas:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/course_platform
JWT_SECRET=your_super_secret_key_change_this
```

### 4. Start Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server will run on `http://localhost:5000`

---

## API Endpoints

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Get current user |
| PUT | `/api/auth/profile` | Yes | Update profile |
| PUT | `/api/auth/change-password` | Yes | Change password |

### Courses
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/courses` | No | Get all published courses |
| GET | `/api/courses/featured` | No | Get featured courses |
| GET | `/api/courses/:id` | No | Get course by ID/slug |
| GET | `/api/courses/admin/all` | Admin | Get all courses |
| POST | `/api/courses` | Admin | Create course |
| PUT | `/api/courses/:id` | Admin | Update course |
| DELETE | `/api/courses/:id` | Admin | Delete course |

### Lessons
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/lessons/course/:courseId` | No | Get lessons |
| POST | `/api/lessons/course/:courseId` | Admin | Create lesson |
| PUT | `/api/lessons/:id` | Admin | Update lesson |
| DELETE | `/api/lessons/:id` | Admin | Delete lesson |
| POST | `/api/lessons/complete` | Yes | Mark lesson complete |
| GET | `/api/lessons/completions/:courseId` | Yes | Get completions |

### Enrollments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/enrollments` | Yes | Enroll in course |
| GET | `/api/enrollments/my` | Yes | My enrollments |
| GET | `/api/enrollments/all` | Admin | All enrollments |
| PUT | `/api/enrollments/:courseId/progress` | Yes | Update progress |
| GET | `/api/enrollments/check/:courseId` | Yes | Check enrollment |

### Quizzes
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/quizzes/course/:courseId` | Yes | Get quizzes |
| GET | `/api/quizzes/admin/all` | Admin | All quizzes |
| POST | `/api/quizzes` | Admin | Create quiz |
| PUT | `/api/quizzes/:id` | Admin | Update quiz |
| DELETE | `/api/quizzes/:id` | Admin | Delete quiz |
| POST | `/api/quizzes/attempt` | Yes | Submit attempt |
| GET | `/api/quizzes/attempts/my` | Yes | My attempts |

### Certificates
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/certificates` | Yes | Issue certificate |
| GET | `/api/certificates/verify/:certId` | No | Verify certificate |
| GET | `/api/certificates/my` | Yes | My certificates |
| GET | `/api/certificates/all` | Admin | All certificates |
| DELETE | `/api/certificates/:id` | Admin | Delete certificate |

### Reviews
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/reviews/course/:courseId` | No | Get reviews |
| POST | `/api/reviews` | Yes | Create review |
| PUT | `/api/reviews/:id/approve` | Admin | Approve review |
| DELETE | `/api/reviews/:id` | Admin | Delete review |

### Coupons
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/coupons` | Admin | All coupons |
| POST | `/api/coupons` | Admin | Create coupon |
| PUT | `/api/coupons/:id` | Admin | Update coupon |
| DELETE | `/api/coupons/:id` | Admin | Delete coupon |
| POST | `/api/coupons/apply` | Yes | Apply coupon |

### Discussions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/discussions/course/:courseId` | Yes | Get posts |
| GET | `/api/discussions/:postId/replies` | Yes | Get replies |
| POST | `/api/discussions` | Yes | Create post |
| PUT | `/api/discussions/:id/upvote` | Yes | Toggle upvote |
| PUT | `/api/discussions/:id/pin` | Admin | Toggle pin |
| DELETE | `/api/discussions/:id` | Yes | Delete post |

### Chat
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/chat` | Yes | Get messages |
| POST | `/api/chat` | Yes | Send message |
| DELETE | `/api/chat/:id` | Admin | Delete message |

### Live Sessions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/live-sessions` | No | Get sessions |
| POST | `/api/live-sessions` | Admin | Create session |
| PUT | `/api/live-sessions/:id` | Admin | Update session |
| DELETE | `/api/live-sessions/:id` | Admin | Delete session |

### Notifications
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/notifications` | Yes | My notifications |
| PUT | `/api/notifications/:id/read` | Yes | Mark read |
| PUT | `/api/notifications/read-all` | Yes | Mark all read |
| POST | `/api/notifications` | Admin | Create notification |

### Attendance
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/attendance` | Admin | Get attendance |
| POST | `/api/attendance` | Admin | Mark attendance |
| GET | `/api/attendance/my` | Yes | My attendance |

### Security
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/security/violation` | Yes | Report violation |
| GET | `/api/security/violations` | Admin | Get violations |
| POST | `/api/security/device` | Yes | Register device |
| GET | `/api/security/devices` | Yes | Get devices |
| POST | `/api/security/session` | Yes | Create session |

### Analytics
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/analytics/dashboard` | Admin | Dashboard stats |

### Contact
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/contact` | No | Submit message |
| GET | `/api/contact` | Admin | Get messages |
| DELETE | `/api/contact/:id` | Admin | Delete message |

---

## Frontend Integration

Update your frontend API base URL:
```javascript
const API_BASE = 'http://localhost:5000/api';
```

Add JWT token to all authenticated requests:
```javascript
const token = localStorage.getItem('token');
fetch(`${API_BASE}/courses`, {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

## Creating Admin User
After registering, update user role in MongoDB:
```javascript
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
```
