import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MIService } from '@infor-up/m3-odin-angular';

@Injectable({
   providedIn: 'root'
})
export class Cus204Service {

   constructor(private miService: MIService) { }

   // Get employees from MNS150
   getEmployees(company: string, divi: string,): Observable<any> {
      const request = {
         program: 'MNS150MI',
         transaction: 'LstUserData',
         record: {
            CONO: company,
            DIVI: divi
         },
         maxReturnedRecords: 10000
      };
      return this.miService.execute(request);
   }

   // Get work centers from PDS010
   getWorkCenters(company: string): Observable<any> {
      const request = {
         program: 'PDS010MI',
         transaction: 'List',
         record: {
            CONO: company
         },
         maxReturnedRecords: 10000
      };
      return this.miService.execute(request);
   }

   // Get employee work center connections
   getEmployeeWorkCenters(company: string, divi: string, employeeId?: string, workCenter?: string): Observable<any> {
      const request = {
         program: 'EXT001MI',
         transaction: 'LstEmpWorkCentr',
         record: {
            CONO: company,
            DIVI: divi,
            ...(employeeId && { USID: employeeId }),
            ...(workCenter && { PLGR: workCenter })
         },
         maxReturnedRecords: 10000
      };
      return this.miService.execute(request);
   }

   // Add employee work center connection
   addEmployeeWorkCenter(company: string, employeeId: string, workCenter: string, divi: string): Observable<any> {
      const request = {
         program: 'EXT001MI',
         transaction: 'AddEmpWorkCentr',
         record: {
            CONO: company,
            USID: employeeId,
            PLGR: workCenter,
            DIVI: divi
         }
      };
      return this.miService.execute(request);
   }

   // Delete employee work center connection
   deleteEmployeeWorkCenter(company: string, employeeId: string, workCenter: string, divi: string): Observable<any> {
      const request = {
         program: 'EXT001MI',
         transaction: 'DltEmpWorkCentr',
         record: {
            CONO: company,
            USID: employeeId,
            PLGR: workCenter,
            DIVI: divi,
         }
      };
      return this.miService.execute(request);
   }

   // Check if employee work center connection exists
   checkEmployeeWorkCenter(company: string, employeeId: string, workCenter: string, divi: string): Observable<any> {
      const request = {
         program: 'CUS204MI',
         transaction: 'Get',
         record: {
            CONO: company,
            USID: employeeId,
            PLGR: workCenter,
            DIVI: divi
         }
      };
      return this.miService.execute(request);
   }
}
