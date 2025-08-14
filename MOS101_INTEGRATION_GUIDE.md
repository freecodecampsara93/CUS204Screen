# MOS101 Integration Guide for CUS204 Work Center Filtering

## Overview
This guide explains how to integrate the CUS204 work center filtering into MOS101 to control operation and material visibility based on user assignments.

## Integration Steps

### 1. Import the Filter Service
Add the filtering service to your MOS101 component:

```typescript
import { Mos101FilterService } from './mos101-filter.service';

constructor(
  private mos101FilterService: Mos101FilterService,
  private userService: UserService,
  // ... other services
) {}
```

### 2. Initialize User Permissions
Call this when MOS101 loads to get the current user's work center assignments:

```typescript
ngOnInit() {
  this.userService.getUserContext().subscribe(userContext => {
    // Initialize user permissions based on CUS204 data
    this.mos101FilterService.initializeUserPermissions(
      userContext.currentCompany,
      userContext.currentDivision,
      userContext.user // or however you get the current user ID
    ).subscribe(success => {
      if (success) {
        console.log('User permissions initialized');
        this.loadWorkOrderData(); // Load data after permissions are set
      }
    });
  });
}
```

### 3. Filter Operations
When loading operations, filter them based on user's work center access:

```typescript
loadOperations() {
  // Your existing code to get operations
  this.getOperationsFromAPI().subscribe(operations => {
    // Filter operations based on user's assigned work centers
    this.visibleOperations = this.mos101FilterService.filterOperations(operations);
    
    // Update your UI with filtered operations
    this.updateOperationsDisplay();
  });
}
```

### 4. Filter Materials
Filter materials to only show those linked to visible operations:

```typescript
loadMaterials() {
  // Your existing code to get materials
  this.getMaterialsFromAPI().subscribe(materials => {
    // Filter materials based on visible operations
    this.visibleMaterials = this.mos101FilterService.filterMaterials(
      materials, 
      this.visibleOperations
    );
    
    // Update your UI with filtered materials
    this.updateMaterialsDisplay();
  });
}
```

### 5. Real-time Filtering
For individual operation checks (useful for dynamic filtering):

```typescript
// Check if a specific operation should be visible
isOperationVisible(operation: any): boolean {
  const workCenter = operation.QOPLGR; // or however you access work center
  return this.mos101FilterService.canViewOperation(workCenter);
}

// Use in templates
// *ngIf="isOperationVisible(operation)"
```

## Example Implementation

```typescript
export class MOS101Component implements OnInit {
  operations: any[] = [];
  materials: any[] = [];
  visibleOperations: any[] = [];
  visibleMaterials: any[] = [];

  constructor(
    private mos101FilterService: Mos101FilterService,
    private userService: UserService
  ) {}

  ngOnInit() {
    this.initializeUserAccess();
  }

  initializeUserAccess() {
    this.userService.getUserContext().subscribe(userContext => {
      this.mos101FilterService.initializeUserPermissions(
        userContext.currentCompany,
        userContext.currentDivision,
        userContext.user
      ).subscribe(() => {
        this.loadWorkOrderData();
      });
    });
  }

  loadWorkOrderData() {
    // Load operations
    this.loadOperations().subscribe(operations => {
      this.operations = operations;
      this.visibleOperations = this.mos101FilterService.filterOperations(operations);
      
      // Load materials after operations are filtered
      this.loadMaterials().subscribe(materials => {
        this.materials = materials;
        this.visibleMaterials = this.mos101FilterService.filterMaterials(
          materials, 
          this.visibleOperations
        );
      });
    });
  }

  // Your existing methods for loading data...
}
```

## Key Points

1. **Admin Users**: Users with no work center assignments in CUS204 can see all operations
2. **Restricted Users**: Users see only operations where `MMOOPE.QOPLGR` matches their assigned work centers
3. **Material Filtering**: Materials are shown only if their operation (`MMOMAT.QMOPNO = MMOOPE.QOOPNO`) is visible
4. **Error Handling**: If CUS204 data can't be loaded, user gets admin access (fail-safe)
5. **Performance**: Work center assignments are cached after first load

## Testing

1. **Create test user** in CUS204 with specific work center assignments
2. **Login as that user** in MOS101
3. **Verify** only operations from assigned work centers are visible
4. **Check materials** are filtered to match visible operations
5. **Test admin user** (no CUS204 assignments) sees all operations

## Troubleshooting

- Check browser console for API errors
- Verify EXT001MI program is accessible from MOS101
- Ensure user ID format matches between systems
- Test with admin user first to verify base functionality