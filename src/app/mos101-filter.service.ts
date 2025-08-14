import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { MIService } from '@infor-up/m3-odin-angular';

@Injectable({
  providedIn: 'root'
})
export class Mos101FilterService {

  private userWorkCenters: string[] = [];
  private isAdmin = false;

  constructor(private miService: MIService) { }

  // Get current user's assigned work centers
  getUserWorkCenters(company: string, division: string, userId: string): Observable<string[]> {
    const request = {
      program: 'EXT001MI',
      transaction: 'LstEmpWorkCentr',
      record: {
        CONO: company,
        DIVI: division,
        USID: userId
      },
      maxReturnedRecords: 10000
    };

    return this.miService.execute(request).pipe(
      map((response: any) => {
        const workCenters = response.items?.map((item: any) => item.PLGR) || [];
        this.userWorkCenters = workCenters;
        this.isAdmin = workCenters.length === 0; // If no restrictions, user is admin
        return workCenters;
      }),
      catchError(() => {
        this.userWorkCenters = [];
        this.isAdmin = true; // On error, allow all access
        return of([]);
      })
    );
  }

  // Check if user can see operation based on work center
  canViewOperation(operationWorkCenter: string): boolean {
    // Admin users (no work center restrictions) can see all
    if (this.isAdmin || this.userWorkCenters.length === 0) {
      return true;
    }
    
    // Check if operation's work center is in user's assigned work centers
    return this.userWorkCenters.includes(operationWorkCenter);
  }

  // Filter operations array based on user's work center access
  filterOperations(operations: any[]): any[] {
    if (this.isAdmin || this.userWorkCenters.length === 0) {
      return operations; // Return all operations for admin users
    }

    return operations.filter(operation => {
      const workCenter = operation.QOPLGR || operation.workCenter || operation.PLGR;
      return this.canViewOperation(workCenter);
    });
  }

  // Filter materials based on visible operations
  filterMaterials(materials: any[], visibleOperations: any[]): any[] {
    if (this.isAdmin || this.userWorkCenters.length === 0) {
      return materials; // Return all materials for admin users
    }

    // Get operation numbers from visible operations
    const visibleOpNumbers = visibleOperations.map(op => 
      op.QOOPNO || op.operationNumber || op.OPNO
    );

    return materials.filter(material => {
      const materialOpNumber = material.QMOPNO || material.operationNumber || material.OPNO;
      return visibleOpNumbers.includes(materialOpNumber);
    });
  }

  // Get user's work centers (cached)
  getCachedUserWorkCenters(): string[] {
    return this.userWorkCenters;
  }

  // Check if user is admin (no work center restrictions)
  isUserAdmin(): boolean {
    return this.isAdmin;
  }

  // Initialize user permissions (call this when MOS101 loads)
  initializeUserPermissions(company: string, division: string, userId: string): Observable<boolean> {
    return this.getUserWorkCenters(company, division, userId).pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }
}