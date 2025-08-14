# CUS204 - M3 Employee Connect WC Implementation

## Overview
This Angular application implements the CUS204 screen for linking M3 users to Work Centers, controlling visibility in MOS101.

## Features Implemented

### 1. Employee Selection
- **Employee ID**: Dropdown lookup from MNS150MI (LstUsers)
- **Employee Name**: Auto-populated from selected employee (read-only)

### 2. Work Center Assignment
- **Work Center**: Dropdown lookup from PDS010MI (LstWorkCenter)
- **Connect to All WCs**: Checkbox to automatically link user to all work centers

### 3. Data Management
- **Add Connections**: Create employee-work center links via CUS204MI
- **Delete Connections**: Remove existing links
- **Duplicate Prevention**: Validates against existing connections
- **Bulk Assignment**: "Connect to All WCs" creates multiple records

### 4. Data Display
- **Connection List**: Shows all current employee-work center assignments
- **Real-time Updates**: List refreshes after add/delete operations

## MI Programs Used

| Program | Transaction | Purpose |
|---------|-------------|---------|
| MNS150MI | LstUserData | Get employee list |
| PDS010MI | List | Get work center list |
| CUS204MI | List | Get employee-work center connections |
| CUS204MI | Add | Create new connection |
| CUS204MI | Delete | Remove connection |
| CUS204MI | Get | Check if connection exists |

## Data Fields

| Field | Source | M3 Field | Description |
|-------|--------|----------|-------------|
| Employee ID | MNS150MI | USID | User ID from MNS150 |
| Employee Name | MNS150MI | TX40 | User name |
| Work Center | PDS010MI | PLGR | Work center from PDS010 |

## Validation Rules

1. **No Duplicates**: Prevents creating duplicate employee-work center records
2. **Required Fields**: Employee ID is mandatory
3. **Work Center Logic**: Either select specific work center OR use "Connect to All WCs"
4. **Deletion Allowed**: Users can delete and recreate connections

## MOS101 Integration (Future)

The CUS204 data will be used to filter MOS101 visibility:

- **Work Order Operations**: Show only if `MMOOPE.QOPLGR` matches user's assigned work centers
- **Material Lines**: Show only if linked to visible operations (`MMOMAT.QMOPNO = MMOOPE.QOOPNO`)

## Technical Implementation

### Components
- **AppComponent**: Main component handling UI and business logic
- **Cus204Service**: Service for MI program calls
- **Angular Forms**: Two-way data binding with ngModel

### Dependencies
- **@infor-up/m3-odin-angular**: M3 integration
- **ids-enterprise-ng**: SoHo XI components
- **Angular Forms**: Form handling

### Error Handling
- MI program call failures logged via CoreBase.logError()
- User feedback for validation errors
- Graceful handling of empty datasets

## Usage Instructions

1. **Select Employee**: Choose from dropdown populated from MNS150
2. **Choose Work Center**: Either select specific work center or check "Connect to All WCs"
3. **Add Connection**: Click "Add Connection" to create the link
4. **Manage Connections**: View all connections in the table below
5. **Delete Connections**: Use "Delete" button to remove specific connections

## Future Enhancements

1. **MOS101 Integration**: Implement filtering logic in MOS101
2. **Bulk Operations**: Select multiple connections for deletion
3. **Search/Filter**: Add search functionality to connection list
4. **Audit Trail**: Track who created/deleted connections and when
5. **Role-based Access**: Restrict who can manage connections
