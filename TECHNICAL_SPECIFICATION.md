# CUS204Screen - Technical Specification Document

## 1. Project Overview

### 1.1 Project Name
CUS204Screen - M3 Employee Work Center Management System

### 1.2 Purpose
Manage employee-to-work center assignments in Infor M3 ERP to control access visibility in manufacturing operations (MOS101).

### 1.3 Scope
- Employee work center assignment management
- CRUD operations for employee-work center connections
- Integration with M3 MI programs
- Foundation for MOS101 access control filtering

---

## 2. System Architecture

### 2.1 Technology Stack

| Component | Technology | Version |
|-----------|------------|---------|
| Framework | Angular | 14.2.0 |
| Language | TypeScript | 4.7.2 |
| M3 Integration | @infor-up/m3-odin | 6.0.0 |
| M3 Angular SDK | @infor-up/m3-odin-angular | 6.0.0 |
| UI Components | ids-enterprise-ng | 14.0.0 |
| Build Tool | Angular CLI | 14.2.13 |
| Testing | Jasmine/Karma | 4.3.0/6.4.0 |

### 2.2 Application Architecture

```
┌─────────────────────────────────────────┐
│         Presentation Layer              │
│  (AppComponent + HTML Template)         │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Service Layer                   │
│  ┌────────────────────────────────┐    │
│  │  Cus204Service                 │    │
│  │  ToastService                  │    │
│  │  Mos101FilterService           │    │
│  └────────────────────────────────┘    │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      M3 Integration Layer               │
│  (MIService - Odin SDK)                 │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Infor M3 ERP System             │
│  (MI Programs: MNS150MI, PDS010MI,      │
│   EXT001MI, CUS204MI)                   │
└─────────────────────────────────────────┘
```

### 2.3 Component Structure

```
src/app/
├── app.component.ts          # Main component (business logic)
├── app.component.html        # UI template
├── app.component.css         # Component styles
├── app.module.ts             # Application module
├── cus204.service.ts         # M3 API service
├── toast.service.ts          # Notification service
└── mos101-filter.service.ts  # MOS101 filtering logic
```

---

## 3. Data Model

### 3.1 TypeScript Interfaces

#### Employee Interface
```typescript
interface Employee {
   employeeId: string;      // M3 User ID (USID)
   employeeName: string;    // User Name (TX40)
}
```

#### WorkCenter Interface
```typescript
interface WorkCenter {
   workCenter: string;      // Work Center ID (PLGR)
   description: string;     // Work Center Description
}
```

#### EmployeeWorkCenter Interface
```typescript
interface EmployeeWorkCenter {
   id?: string;             // Composite key: employeeId + workCenter
   employeeId: string;      // M3 User ID
   employeeName: string;    // User Name (for display)
   workCenter: string;      // Work Center ID
}
```

### 3.2 M3 Field Mapping

| Application Field | M3 Field | M3 Program | Description |
|------------------|----------|------------|-------------|
| employeeId | USID | MNS150MI | User ID |
| employeeName | TX40 | MNS150MI | User Name |
| workCenter | PLGR | PDS010MI | Work Center |
| company | CONO | All | Company Number |
| division | DIVI | All | Division |

---

## 4. M3 Integration

### 4.1 MI Programs Used

#### MNS150MI - User Management
**Transaction: LstUserData**
- **Purpose**: Retrieve list of M3 users
- **Input**: CONO, DIVI
- **Output**: USID, TX40 (User ID, Name)
- **Max Records**: 10,000

#### PDS010MI - Work Center Management
**Transaction: List**
- **Purpose**: Retrieve list of work centers
- **Input**: CONO
- **Output**: PLGR, TX40 (Work Center, Description)
- **Max Records**: 10,000

#### EXT001MI - Employee Work Center Management (Custom)
**Transaction: LstEmpWorkCentr**
- **Purpose**: List employee-work center connections
- **Input**: CONO, DIVI, USID (optional), PLGR (optional)
- **Output**: USID, PLGR
- **Max Records**: 10,000

**Transaction: AddEmpWorkCentr**
- **Purpose**: Create employee-work center connection
- **Input**: CONO, DIVI, USID, PLGR
- **Output**: Success/Error

**Transaction: DltEmpWorkCentr**
- **Purpose**: Delete employee-work center connection
- **Input**: CONO, DIVI, USID, PLGR
- **Output**: Success/Error

#### CUS204MI - Legacy Program (Reference)
**Transaction: Get**
- **Purpose**: Check if connection exists
- **Input**: CONO, DIVI, USID, PLGR
- **Output**: Connection details or error

### 4.2 API Request Structure

```typescript
const request = {
   program: 'PROGRAM_NAME',
   transaction: 'TRANSACTION_NAME',
   record: {
      CONO: company,
      DIVI: division,
      // Additional fields
   },
   maxReturnedRecords: 10000
};
```

---

## 5. Functional Requirements

### 5.1 Employee Management

**FR-1: Load Employees**
- System shall retrieve all users from MNS150MI
- Display in dropdown with ID and Name
- Handle empty result sets gracefully

**FR-2: Employee Selection**
- User selects employee from dropdown
- System auto-populates employee name (read-only)
- Selection triggers form validation

### 5.2 Work Center Management

**FR-3: Load Work Centers**
- System shall retrieve all work centers from PDS010MI
- Display in dropdown with ID and Description
- Handle empty result sets gracefully

**FR-4: Work Center Selection**
- User selects specific work center OR
- User checks "Connect to All WCs" checkbox
- Mutual exclusivity enforced

### 5.3 Connection Management

**FR-5: Add Single Connection**
- Validate employee and work center selected
- Check for duplicate connections
- Create connection via EXT001MI.AddEmpWorkCentr
- Display success/error notification
- Refresh connection list

**FR-6: Add Bulk Connections**
- Validate employee selected
- Iterate through all work centers
- Skip existing connections
- Create new connections via EXT001MI
- Display summary notification
- Refresh connection list

**FR-7: Delete Connections**
- Support three deletion modes:
  - Delete selected rows
  - Delete filtered rows
  - Delete all rows
- Confirm deletion with modal dialog
- Execute deletion via EXT001MI.DltEmpWorkCentr
- Display success/error notification
- Refresh connection list

**FR-8: View Connections**
- Display all connections in table
- Show Employee ID, Name, Work Center
- Support row selection (checkbox)
- Support select all functionality

**FR-9: Filter Connections**
- Text-based filter on all columns
- Real-time filtering as user types
- Update filtered count display

### 5.4 Validation Rules

**VR-1: Required Fields**
- Employee ID required for all operations
- Work Center required unless "Connect to All WCs" checked

**VR-2: Duplicate Prevention**
- System checks existing connections before adding
- Display error if duplicate detected
- Allow deletion and recreation

**VR-3: Data Integrity**
- Validate company and division from user context
- Ensure M3 API responses are valid
- Handle API errors gracefully

---

## 6. Non-Functional Requirements

### 6.1 Performance

**NFR-1: Response Time**
- Page load: < 3 seconds
- API calls: < 2 seconds per request
- Bulk operations: Progress indication required

**NFR-2: Data Volume**
- Support up to 10,000 employees
- Support up to 10,000 work centers
- Support up to 100,000 connections

### 6.2 Usability

**NFR-3: User Interface**
- Consistent with Infor Design System (SoHo XI)
- Responsive layout
- Clear error messages
- Loading indicators for async operations

**NFR-4: Accessibility**
- Keyboard navigation support
- Screen reader compatible
- WCAG 2.1 Level AA compliance

### 6.3 Security

**NFR-5: Authentication**
- Leverage M3 Odin authentication
- User context from M3 session
- No local credential storage

**NFR-6: Authorization**
- Respect M3 user permissions
- Company/Division isolation
- Audit trail via M3 logging

### 6.4 Reliability

**NFR-7: Error Handling**
- Graceful degradation on API failures
- User-friendly error messages
- Logging via CoreBase.logError()

**NFR-8: Data Consistency**
- Refresh data after mutations
- Validate data before operations
- Handle concurrent modifications

---

## 7. User Interface Specification

### 7.1 Layout Structure

```
┌─────────────────────────────────────────────┐
│  CUS204 - Employee Work Center Management   │
├─────────────────────────────────────────────┤
│  Employee Selection                         │
│  ┌─────────────────┐  ┌──────────────────┐ │
│  │ Employee ID ▼   │  │ Employee Name    │ │
│  └─────────────────┘  └──────────────────┘ │
│                                             │
│  Work Center Assignment                     │
│  ┌─────────────────┐  ☐ Connect to All WCs │
│  │ Work Center ▼   │                        │
│  └─────────────────┘                        │
│                                             │
│  [Add Connection]  [Clear]                  │
├─────────────────────────────────────────────┤
│  Connection Management                      │
│  ┌─────────────────────────────────────┐   │
│  │ Filter: [____________]              │   │
│  └─────────────────────────────────────┘   │
│                                             │
│  [Delete Selected] [Delete Filtered] [All] │
│                                             │
│  ┌─────────────────────────────────────┐   │
│  │ ☐ │ Employee ID │ Name │ Work Center│   │
│  ├───┼─────────────┼──────┼────────────┤   │
│  │ ☐ │ USER001     │ John │ WC001      │   │
│  │ ☐ │ USER002     │ Jane │ WC002      │   │
│  └─────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

### 7.2 UI Components

| Component | Type | Purpose |
|-----------|------|---------|
| Employee Dropdown | soho-dropdown | Select employee |
| Employee Name | soho-input (readonly) | Display name |
| Work Center Dropdown | soho-dropdown | Select work center |
| Connect All Checkbox | soho-checkbox | Bulk assignment |
| Add Button | soho-button (primary) | Create connection |
| Clear Button | soho-button (secondary) | Reset form |
| Filter Input | soho-input | Filter table |
| Delete Buttons | soho-button (destructive) | Remove connections |
| Data Table | soho-datagrid | Display connections |
| Toast Notifications | soho-toast | User feedback |
| Modal Dialogs | soho-modal | Confirmations |

### 7.3 User Interactions

**Add Connection Flow:**
1. User selects employee → Name auto-populates
2. User selects work center OR checks "Connect to All"
3. User clicks "Add Connection"
4. System validates and creates connection(s)
5. Toast notification displays result
6. Form clears, table refreshes

**Delete Connection Flow:**
1. User selects rows OR applies filter
2. User clicks delete button
3. Confirmation modal appears
4. User confirms deletion
5. System deletes connections
6. Toast notification displays result
7. Table refreshes

---

## 8. Service Layer Specification

### 8.1 Cus204Service

**Purpose**: Handle all M3 API interactions

**Methods:**

```typescript
getEmployees(company: string, divi: string): Observable<any>
getWorkCenters(company: string): Observable<any>
getEmployeeWorkCenters(company: string, divi: string, 
                       employeeId?: string, workCenter?: string): Observable<any>
addEmployeeWorkCenter(company: string, employeeId: string, 
                      workCenter: string, divi: string): Observable<any>
deleteEmployeeWorkCenter(company: string, employeeId: string, 
                         workCenter: string, divi: string): Observable<any>
checkEmployeeWorkCenter(company: string, employeeId: string, 
                        workCenter: string, divi: string): Observable<any>
```

### 8.2 ToastService

**Purpose**: Display user notifications

**Methods:**

```typescript
showSuccess(message: string): void
showError(message: string): void
showInfo(message: string): void
showWarning(message: string): void
```

### 8.3 Mos101FilterService

**Purpose**: Filter MOS101 operations based on user assignments

**Methods:**

```typescript
initializeUserPermissions(company: string, division: string, 
                          userId: string): Observable<boolean>
canViewOperation(workCenter: string): boolean
filterOperations(operations: any[]): any[]
filterMaterials(materials: any[], visibleOperations: any[]): any[]
```

---

## 9. Error Handling

### 9.1 Error Categories

| Category | Handling Strategy |
|----------|------------------|
| Network Errors | Display error toast, log to console |
| API Errors | Parse M3 error message, display to user |
| Validation Errors | Display inline validation messages |
| Duplicate Errors | Specific error message about existing connection |
| Permission Errors | Display access denied message |

### 9.2 Error Messages

```typescript
// Validation Errors
"Please select an employee to proceed with connection to all work centers."
"Please select an employee and work center to proceed with the individual user–work center connection."

// Duplicate Errors
"The selected work center is already linked to the employee/user."

// Success Messages
"User {employeeId} is now connected to work center {workCenter}"
"User {employeeId} is now connected to all {count} work centers"
"{count} selected connection(s) were deleted successfully"

// API Errors
"Failed to connect employee to work center: {error}"
"Error loading employees: {error}"
```

---

## 10. Testing Strategy

### 10.1 Unit Testing

**Components to Test:**
- AppComponent business logic
- Cus204Service API calls
- ToastService notifications
- Mos101FilterService filtering logic

**Test Coverage Target:** 80%

### 10.2 Integration Testing

**Scenarios:**
- Employee selection and name population
- Single work center connection creation
- Bulk work center connection creation
- Connection deletion (single, filtered, all)
- Duplicate prevention
- Filter functionality

### 10.3 E2E Testing

**User Flows:**
1. Complete add connection workflow
2. Complete delete connection workflow
3. Bulk operations workflow
4. Error handling scenarios

### 10.4 M3 Integration Testing

**Test Cases:**
- MNS150MI returns valid employee data
- PDS010MI returns valid work center data
- EXT001MI CRUD operations function correctly
- Error responses handled appropriately

---

## 11. Deployment

### 11.1 Build Configuration

**Development:**
```bash
ng serve
# Runs on http://localhost:4200
```

**Production:**
```bash
ng build --configuration production
# Output: dist/ directory
```

### 11.2 Environment Configuration

**environment.ts (Development)**
```typescript
export const environment = {
  production: false,
  m3ApiUrl: 'http://localhost:8080/m3api-rest'
};
```

**environment.prod.ts (Production)**
```typescript
export const environment = {
  production: true,
  m3ApiUrl: '/m3api-rest'
};
```

### 11.3 Deployment Requirements

- Node.js 16.x or higher
- Angular CLI 14.2.13
- Access to M3 environment
- M3 Odin SDK configured
- EXT001MI custom program deployed in M3

### 11.4 Configuration Files

| File | Purpose |
|------|---------|
| angular.json | Angular build configuration |
| package.json | Dependencies and scripts |
| tsconfig.json | TypeScript compiler options |
| odin.json | M3 Odin SDK configuration |

---

## 12. Future Enhancements

### 12.1 Phase 2 Features

**FE-1: MOS101 Integration**
- Implement filtering in MOS101 screen
- Real-time access control based on CUS204 data
- Performance optimization for large datasets

**FE-2: Bulk Import/Export**
- CSV import for bulk assignments
- Excel export of current assignments
- Template download functionality

**FE-3: Audit Trail**
- Track creation/deletion timestamps
- Record user who made changes
- Change history view

**FE-4: Advanced Filtering**
- Multi-column sorting
- Advanced search with operators
- Saved filter presets

**FE-5: Role-Based Access**
- Admin vs. User roles
- Restrict who can manage connections
- Approval workflow for changes

### 12.2 Technical Improvements

**TI-1: Performance Optimization**
- Implement virtual scrolling for large tables
- Lazy loading for dropdowns
- Caching strategy for reference data

**TI-2: Offline Support**
- Service worker implementation
- Offline data caching
- Sync when connection restored

**TI-3: Internationalization**
- Multi-language support
- Localized date/time formats
- RTL language support

---

## 13. Dependencies

### 13.1 Runtime Dependencies

```json
{
  "@angular/animations": "^14.2.0",
  "@angular/common": "^14.2.0",
  "@angular/core": "^14.2.0",
  "@angular/forms": "^14.2.0",
  "@infor-up/m3-odin": "6.0.0",
  "@infor-up/m3-odin-angular": "6.0.0",
  "ids-enterprise-ng": "^14.0.0",
  "rxjs": "~7.5.0"
}
```

### 13.2 Development Dependencies

```json
{
  "@angular-devkit/build-angular": "^14.2.13",
  "@angular/cli": "~14.2.13",
  "@angular/compiler-cli": "^14.2.0",
  "jasmine-core": "~4.3.0",
  "karma": "~6.4.0",
  "typescript": "~4.7.2"
}
```

---

## 14. Glossary

| Term | Definition |
|------|------------|
| M3 | Infor M3 ERP System |
| MI Program | M3 API Program Interface |
| Work Center | Manufacturing work center/resource |
| CONO | Company Number in M3 |
| DIVI | Division in M3 |
| USID | User ID in M3 |
| PLGR | Work Center ID in M3 |
| MOS101 | Manufacturing Operations Screen |
| Odin SDK | M3 Integration SDK |
| SoHo XI | Infor Design System |

---

## 15. References

- [Angular Documentation](https://angular.io/docs)
- [M3 Odin SDK Documentation](https://m3.infor.com)
- [IDS Enterprise Components](https://github.com/infor-design/enterprise)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

---

## Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2024 | Development Team | Initial specification |

---

**End of Technical Specification Document**
