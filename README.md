# FoodBridge – Food Redistribution Platform

## 1. Project Overview

FoodBridge is a food redistribution platform that connects food donors with people who need food. It helps reduce food wastage by allowing donors to list surplus food and recipients to browse and reserve available donations.

The platform provides two user roles: Donor and Recipient. Donors can manage food donations, while recipients can view and reserve available food.

## 2. Problem Statement

A significant amount of edible food is wasted while many people struggle to access food. FoodBridge aims to address this problem by providing a centralized platform that connects people with surplus food to potential recipients.

The objective is to make food redistribution more organized, accessible, and efficient.

## 3. Project Objectives

- Reduce food wastage through food redistribution.
- Connect donors and recipients through a common platform.
- Allow donors to add, view, and delete food donations.
- Allow recipients to browse and reserve available food.
- Track food donation status from availability to completion.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend development server | Vite |
| Backend | Java, Spring Boot |
| API | REST APIs |
| Database | MySQL |
| ORM | Spring Data JPA, Hibernate |
| API Testing | Postman |
| IDE | Spring Tools Suite |
| Version Control | Git |
| Repository Hosting | GitHub |

## 5. User Roles

### Donor
- Register and log in.
- Add food donation details.
- View their food donations.
- Delete food donations.
- Mark reserved donations as completed.

### Recipient
- Register and log in.
- Browse available food donations.
- View food details.
- Reserve available food donations.

## 6. Main Features

**User Registration and Login:** Users can register and log in with their respective roles.

**Food Donation Management:** Donors can add food details, including food name, quantity, location, and expiry date.

**Browse Available Food:** Recipients can view donations that are available for reservation.

**Food Reservation:** Recipients can reserve an available food listing. Its status changes to `RESERVED`.

**Completion Tracking:** Reserved donations can be marked as `COMPLETED` after the handover.

## 7. Food Donation Status

| Status | Description |
|---|---|
| AVAILABLE | Food is listed and available for reservation. |
| RESERVED | A recipient has reserved the food. |
| COMPLETED | The donation process has been marked completed. |

### Food Status Flow

```mermaid
flowchart TD
    A([Food Donation Added]) --> B[AVAILABLE]
    B -->|Recipient reserves| C[RESERVED]
    C -->|Donation completed| D[COMPLETED]
    style B fill:#d1fae5,stroke:#059669,color:#064e3b
    style C fill:#fef3c7,stroke:#d97706,color:#78350f
    style D fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
```

## 8. System Architecture

FoodBridge follows a client-server architecture.

1. React provides the user interface.
2. The frontend communicates with the backend through REST APIs.
3. Spring Boot controllers receive HTTP requests.
4. Service classes handle application logic.
5. Spring Data JPA repositories communicate with MySQL.
6. The backend returns responses to the frontend.

### Architecture Diagram

```mermaid
flowchart TB
    Donor["Donor"]
    Recipient["Recipient"]

    subgraph Frontend["Frontend Layer - React + Vite"]
        UI["FoodBridge Web Application"]
        DD["Donor Dashboard"]
        RD["Recipient Dashboard"]
        UI --> DD
        UI --> RD
    end

    subgraph Backend["Backend Layer - Spring Boot"]
        API["REST API Controllers"]
        Service["Service Layer"]
        Repo["Spring Data JPA Repositories"]
        API --> Service
        Service --> Repo
    end

    DB[("MySQL Database")]

    Donor --> UI
    Recipient --> UI
    DD -->|"HTTP Requests"| API
    RD -->|"HTTP Requests"| API
    Repo --> DB
```

## 9. UML Diagrams

### 9.1 Use Case Diagram

Shows the functionalities available to Donors and Recipients.

```mermaid
flowchart LR
    D["👤 Donor"]
    R["👤 Recipient"]

    subgraph System["FoodBridge System"]
        U1(["Register"])
        U2(["Login"])
        U3(["Add Food Donation"])
        U4(["View Own Donations"])
        U5(["Delete Donation"])
        U6(["Complete Donation"])
        U7(["Browse Available Food"])
        U8(["Reserve Food"])
    end

    D --> U1
    D --> U2
    D --> U3
    D --> U4
    D --> U5
    D --> U6

    R --> U1
    R --> U2
    R --> U7
    R --> U8
```

### 9.2 Class Diagram

Represents the main backend classes, attributes, methods, and dependencies.

```mermaid
classDiagram
    class User {
        +Long id
        +String name
        +String email
        +String password
        +Role role
    }

    class FoodDonation {
        +Long id
        +String foodName
        +String quantity
        +String location
        +LocalDate expiryDate
        +Long donorId
        +Long recipientId
        +FoodStatus status
    }

    class Role {
        <<enumeration>>
        DONOR
        RECIPIENT
        DELIVERY_AGENT
    }

    class FoodStatus {
        <<enumeration>>
        AVAILABLE
        RESERVED
        COMPLETED
    }

    class UserController {
        +register()
        +login()
    }

    class FoodController {
        +addFood()
        +getAllFoods()
        +getAvailableFoods()
        +getFoodsByDonor()
        +getFoodsByRecipient()
        +reserveFood()
        +completeFood()
        +deleteFood()
    }

    class UserService {
        +register()
        +login()
    }

    class FoodService {
        +addFood()
        +getAvailableFoods()
        +reserveFood()
        +completeFood()
        +deleteFood()
    }

    class UserRepository {
        <<interface>>
    }

    class FoodRepository {
        <<interface>>
        +findByStatus()
        +findByDonorId()
        +findByRecipientId()
    }

    User --> Role
    FoodDonation --> FoodStatus
    UserController --> UserService
    FoodController --> FoodService
    UserService --> UserRepository
    FoodService --> FoodRepository
```

*Note: FoodDonation currently stores donorId and recipientId as scalar fields. The diagram does not imply that JPA entity relationships have been implemented.*

### 9.3 Sequence Diagram – Adding Food Donation

Shows how a donor adds a new food donation to the system.

```mermaid
sequenceDiagram
    actor Donor
    participant UI as React Frontend
    participant FC as FoodController
    participant FS as FoodService
    participant FR as FoodRepository
    participant DB as MySQL

    Donor->>UI: Enter food details
    UI->>FC: POST /api/foods
    FC->>FS: addFood(food)
    FS->>FR: save(food)
    FR->>DB: Insert food record
    DB-->>FR: Saved record
    FR-->>FS: Food donation
    FS-->>FC: Food donation
    FC-->>UI: Success response
    UI-->>Donor: Display confirmation
```

### 9.4 Sequence Diagram – Reserving Food

Shows how a recipient reserves an available food donation.

```mermaid
sequenceDiagram
    actor Recipient
    participant UI as React Frontend
    participant FC as FoodController
    participant FS as FoodService
    participant FR as FoodRepository
    participant DB as MySQL

    Recipient->>UI: Select available food
    UI->>FC: PUT /api/foods/{id}/reserve?recipientId={id}
    FC->>FS: reserveFood(id, recipientId)
    FS->>FR: Find food by ID
    FR->>DB: Retrieve food
    DB-->>FR: Food details
    FR-->>FS: Food donation

    alt Status is AVAILABLE
        FS->>FS: Set status to RESERVED
        FS->>FS: Set recipientId
        FS->>FR: Save updated food
        FR->>DB: Update food record
        DB-->>FR: Updated record
        FR-->>FS: Updated donation
        FS-->>FC: Reservation successful
        FC-->>UI: Success response
        UI-->>Recipient: Reservation confirmed
    else Status is not AVAILABLE
        FS-->>FC: Reject reservation
        FC-->>UI: Error response
        UI-->>Recipient: Food unavailable
    end
```

### 9.5 Activity Diagram – Food Donation Process

Illustrates the workflow from adding a donation to completing the food handover.

```mermaid
flowchart TD
    A(["Start"]) --> B["Donor Login"]
    B --> C["Enter Food Details"]
    C --> D["Submit Donation"]
    D --> E["Save Donation in Database"]
    E --> F["Status: AVAILABLE"]
    F --> G["Recipient Browses Food"]
    G --> H{"Reserve Food?"}
    H -->|No| G
    H -->|Yes| I["Status: RESERVED"]
    I --> J["Food Handover"]
    J --> K["Mark Donation Completed"]
    K --> L["Status: COMPLETED"]
    L --> M(["End"])

    style F fill:#d1fae5,stroke:#059669,color:#064e3b
    style I fill:#fef3c7,stroke:#d97706,color:#78350f
    style L fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
```

### 9.6 Component Diagram

Shows the major software components and their dependencies.

```mermaid
flowchart TB
    subgraph UI["Presentation Layer"]
        A["React Application"]
        B["Donor Dashboard"]
        C["Recipient Dashboard"]
        A --> B
        A --> C
    end

    subgraph BL["Business Logic Layer"]
        D["FoodController"]
        E["UserController"]
        F["FoodService"]
        G["UserService"]
        D --> F
        E --> G
    end

    subgraph DL["Data Access Layer"]
        H["FoodRepository"]
        I["UserRepository"]
    end

    DB[("MySQL Database")]

    B --> D
    C --> D
    A --> E
    F --> H
    G --> I
    H --> DB
    I --> DB
```

## 10. Backend REST API Endpoints

### User APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/users/register` | Register a user |
| POST | `/api/users/login` | Log in a user |
| GET | `/api/users/agents` | List delivery agents |

### Food APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/foods` | Add a food donation |
| GET | `/api/foods` | Retrieve all donations |
| GET | `/api/foods/available` | Retrieve available donations |
| GET | `/api/foods/donor/{id}` | Retrieve donations by donor |
| GET | `/api/foods/recipient/{id}` | Retrieve donations by recipient |
| PUT | `/api/foods/{id}/reserve?recipientId={id}&agentId={id}` | Reserve a donation and assign a courier |
| DELETE | `/api/foods/{id}` | Delete a donation |

### Delivery APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/deliveries/recipient/{id}` | View reservation status and delivery OTP |
| GET | `/api/deliveries/agent/{id}` | View courier assignments |
| GET | `/api/deliveries/donor/{id}` | View courier assignment status |
| PUT | `/api/deliveries/{id}/arrive?agentId={id}` | Record courier arrival |
| PUT | `/api/deliveries/{id}/complete?agentId={id}&otp={code}` | Verify OTP and complete delivery |

Reservations may include an optional `tipAmount` query parameter (₹0–₹500).
The amount is saved for display only; no payment is charged.

## 11. Sample API Requests

### Add Food Donation

**Endpoint**

```http
POST http://localhost:8080/api/foods
```

**Request body**

```json
{
  "foodName": "Vegetable Biryani",
  "quantity": "5 plates",
  "location": "Vijayawada",
  "expiryDate": "2026-12-18",
  "donorId": 1
}
```

### Reserve Food

```http
PUT http://localhost:8080/api/foods/1/reserve?recipientId=2&agentId=3
```

Delivery agents confirm arrival, then complete a handoff using the OTP shown
to the recipient.

## 12. Database Design

FoodBridge uses MySQL as its relational database.

**Database name:** `foodbridge_db`

### User Table

| Field | Description |
|---|---|
| id | Unique user identifier |
| name | User name |
| email | User email |
| password | User password |
| role | Donor, Recipient, or Delivery Agent |

### FoodDonation Table

| Field | Description |
|---|---|
| id | Unique donation identifier |
| foodName | Name of the food |
| category | Food category |
| quantity | Available quantity |
| location | Pickup location |
| manufactureDate / manufactureTime | When the food was prepared |
| expiryDate | Food expiry date |
| expiryTime | Food expiry time |
| donorId | Donor identifier |
| recipientId | Recipient identifier |
| status | Current donation status |

### Delivery Table

| Field | Description |
|---|---|
| foodId | Reserved food listing |
| donorId | Donor identifier |
| recipientId | Recipient identifier |
| agentId | Assigned courier identifier |
| status | Assigned, arrived, or delivered |
| otp | One-time delivery code |

## 13. Application Structure

```text
FoodBridge/
│
├── src/
│   ├── main/
│   │   ├── java/com/sample/foodbridge/
│   │   │   ├── controller/
│   │   │   │   ├── FoodController.java
│   │   │   │   └── UserController.java
│   │   │   ├── dto/
│   │   │   │   ├── LoginRequest.java
│   │   │   │   ├── RegisterRequest.java
│   │   │   │   └── UserResponse.java
│   │   │   ├── models/
│   │   │   │   ├── FoodDonation.java
│   │   │   │   ├── FoodStatus.java
│   │   │   │   ├── Role.java
│   │   │   │   └── User.java
│   │   │   ├── repository/
│   │   │   │   ├── FoodRepository.java
│   │   │   │   └── UserRepository.java
│   │   │   ├── service/
│   │   │   │   ├── FoodService.java
│   │   │   │   └── UserService.java
│   │   │   └── FoodBridgeApplication.java
│   │   └── resources/
│   │       └── application.properties
│   └── test/
│       └── java/com/sample/foodbridge/
│           └── FoodBridgeApplicationTests.java
│
├── pom.xml
├── mvnw
├── mvnw.cmd
└── README.md
```

The React frontend is maintained as part of the project as frontend development progresses.

## 14. Running the Application

### Prerequisites

- Java JDK
- Node.js and npm
- MySQL Server
- Git
- IDE such as Spring Tools Suite or VS Code

### Step 1: Clone Repository

```bash
git clone https://github.com/pavani0-9/FoodBridge.git
cd FoodBridge
```

### Step 2: Create Database

```sql
CREATE DATABASE foodbridge_db;
```

### Step 3: Configure Database

Update `src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/foodbridge_db
spring.datasource.username=root
spring.datasource.password=${DB_PASSWORD}

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

server.port=8080
```

Set the `DB_PASSWORD` environment variable to your local MySQL password. Never commit database passwords to GitHub.

### Step 4: Run Backend

On Windows:

```bash
.\mvnw.cmd spring-boot:run
```

Backend URL:

```text
http://localhost:8080
```

### Step 5: Run Frontend

Navigate to the frontend directory containing `package.json`:

```bash
npm install
npm run dev
```

The Vite development server typically runs at:

```text
http://localhost:5173
```

Donor, recipient, and delivery-agent registration and login use the backend user
APIs. The donor dashboard publishes and loads listings through `/api/foods`;
recipients load available listings, reserve a full listing with a courier, and
view their delivery OTP. Couriers record arrival and confirm handoff with the
OTP. To use a backend at another address, set
`VITE_API_BASE_URL` in `frontend/.env.local` (for example,
`VITE_API_BASE_URL=http://localhost:8080`) and restart the frontend.

## 15. Testing

The backend tests and end-to-end API checks require a local MySQL database
configured with valid credentials. Delivery assignment and OTP endpoints should
be verified against that configured database.

The backend test suite can be executed using:

```bash
.\mvnw.cmd clean test
```

The backend API calls require the Spring Boot application and MySQL database to
be running. Built-in demo courier accounts still use local prototype data;
registered delivery agents use the backend.

## 16. Team Contributions

FoodBridge is developed collaboratively by a team of four members.

| Team Member | Responsibility |
|---|---|
| Member 1 | Backend setup and user authentication |
| Member 2 | Food donation backend APIs |
| Member 3 | Donor dashboard frontend |
| Member 4 | Recipient dashboard frontend |

Git and GitHub are used for version control and collaboration.

## 17. Food Safety and Limitations

- Donors are responsible for providing accurate food details.
- Recipients should inspect food before accepting it.
- The platform does not independently verify food quality or safety.
- The MVP supports reservation of an entire food listing.
- Real courier payments, maps, AI recommendations, and email notifications are outside the current scope.
- Role-based authorization and ownership validation require further implementation and verification.
- Concurrent reservation protection should be strengthened before production deployment.

## 18. Future Enhancements

- Stronger authentication and role-based access control.
- Improved food expiry validation.
- Reservation concurrency protection.
- Donation history and activity tracking.
- Search and filtering by food type or location.
- Notifications for reservation updates.
- Public deployment of the frontend and backend.

## 19. Conclusion

FoodBridge provides a simple digital solution for connecting food donors with recipients. By allowing donors to list surplus food and recipients to reserve available donations, the platform aims to encourage food redistribution and reduce avoidable food wastage.

The project demonstrates the application of React, Spring Boot, REST APIs, Spring Data JPA, and MySQL in developing a collaborative full-stack web application.

## 20. Repository

**GitHub Repository:**  
https://github.com/pavani0-9/FoodBridge

## Frontend prototype

Run the app from the `frontend` directory with `npm install` followed by `npm run dev`.

The donor, recipient, and delivery-agent screens use the Spring Boot APIs for
registration, login, food listings, reservations, courier assignment, and OTP
verification. A reservation covers the entire listing because that is what the
backend supports. Courier tips and payment processing are not implemented.
Demo courier accounts remain local prototype data; register an agent account
for backend-connected deliveries.
