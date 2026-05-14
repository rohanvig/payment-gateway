# Payment Gateway API

A production-ready payment gateway backend built with NestJS.

## Features

- **User Authentication**: JWT-based registration and login.
- **Card Tokenization**: PCI-DSS compliant storage (only last 4 digits and token preserved).
- **Payment Processing**: State-managed transactions with retry logic.
- **Retry Mechanism**: Exponential backoff for transient bank failures.
- **Observability**: Built-in metrics and logging.
- **Security**: Helmet, CORS, and request validation.

## Tech Stack

- **Framework**: NestJS
- **Database**: Prisma with PostgreSQL (or SQLite/Mock)
- **Security**: JWT, bcrypt, helmet
- **Documentation**: Swagger/OpenAPI

## Getting Started

### Installation

```bash
npm install
```

### Database Setup

```bash
npx prisma generate
npx prisma db push
```

### Running the App

```bash
# development
npm run start

# watch mode
npm run start:dev
```

## API Documentation

Once the server is running, you can access the Swagger UI at:
`http://localhost:3000/api/docs`

## Metrics

System metrics are available at:
`http://localhost:3000/metrics`

## License

MIT
