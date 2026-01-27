import { Component, OnInit } from '@angular/core';
import { CoreBase, IUserContext } from '@infor-up/m3-odin';
import { UserService } from '@infor-up/m3-odin-angular';
import { Cus204Service } from './cus204.service';
import { ToastService } from './toast.service';
import { SohoMessageService } from 'ids-enterprise-ng';

interface Employee {
   employeeId: string;
   employeeName: string;
}

interface WorkCenter {
   workCenter: string;
   description: string;
}

interface EmployeeWorkCenter {
   employeeId: string;
   employeeName: string;
   workCenter: string;
   id?: string;
}

@Component({
   selector: 'app-root',
   templateUrl: './app.component.html',
   styleUrls: ['./app.component.css']
})
export class AppComponent extends CoreBase implements OnInit {
   userContext = {} as IUserContext;
   isBusy = false;

   // Form fields
   selectedEmployeeId = '';
   selectedEmployeeName = '';
   selectedWorkCenter = '';
   connectToAllWCs = false;

   // Data arrays
   employees: Employee[] = [];
   workCenters: WorkCenter[] = [];
   employeeWorkCenters: EmployeeWorkCenter[] = [];
   filteredEmployeeWorkCenters: EmployeeWorkCenter[] = [];

   // Selection
   selectedConnections: EmployeeWorkCenter[] = [];

   // Filter
   filterText = '';

   // Select All
   selectAll = false;
   title: any;

   constructor(private cus204Service: Cus204Service, private userService: UserService, private toastService: ToastService, private messageService: SohoMessageService) {
      super('AppComponent');
   }

   ngOnInit() {
      this.loadInitialData();
   }

   loadInitialData(): void {
      this.setBusy(true);
      this.userService.getUserContext().subscribe((userContext: IUserContext) => {
         this.userContext = userContext;
         // Load employees first, then work centers, then employee work centers
         this.loadEmployees();
         this.loadWorkCenters();
      }, (error) => {
         this.setBusy(false);
         this.logError('Unable to get userContext: ' + error);
      });
   }

   loadEmployees(): void {
      this.cus204Service.getEmployees(this.userContext.currentCompany, this.userContext.DIVI).subscribe((response: any) => {
         this.logInfo('Employee API response: ' + JSON.stringify(response));
         this.employees = response.items?.map((item: any) => ({
            employeeId: item.CMNUSR || item.USID,
            employeeName: item.TX40 || item.NAME
         })) || [];
         this.logInfo('Loaded ' + this.employees.length + ' employees');
         // Load employee work centers after employees are loaded
         this.checkAndLoadEmployeeWorkCenters();
      }, (error) => {
         this.logError('Error loading employees: ' + error);
         this.setBusy(false);
      });
   }

   loadWorkCenters(): void {
      this.cus204Service.getWorkCenters(this.userContext.currentCompany).subscribe((response: any) => {
         this.logInfo('Work Center API response: ' + JSON.stringify(response));
         this.workCenters = response.items?.map((item: any) => ({
            workCenter: item.PLGR,
            description: item.WWTX40 || item.TX40 || item.PLNM
         })) || [];
         this.logInfo('Loaded ' + this.workCenters.length + ' work centers');
         // Load employee work centers after work centers are loaded
         this.checkAndLoadEmployeeWorkCenters();
      }, (error) => {
         this.logError('Error loading work centers: ' + error);
         this.setBusy(false);
      });
   }

   checkAndLoadEmployeeWorkCenters(): void {
      // Only load employee work centers when both employees and work centers are loaded
      if (this.employees.length > 0 && this.workCenters.length > 0) {
         this.loadEmployeeWorkCenters();
      }
   }

   loadEmployeeWorkCenters(): void {
      this.cus204Service.getEmployeeWorkCenters(this.userContext.currentCompany, this.userContext.currentDivision).subscribe((response: any) => {
         this.logInfo('Employee Work Centers API response: ' + JSON.stringify(response));
         this.employeeWorkCenters = response.items?.map((item: any) => {
            // Lookup employee name from employees array
            const employee = this.employees.find(emp => emp.employeeId === item.USID);
            const employeeName = employee?.employeeName || item.TX40 || item.JUTX40 || item.NAME || item.CMNM || 'Unknown';
            this.logInfo('Mapping item: ' + JSON.stringify(item) + ' -> employeeName: ' + employeeName);
            return {
               id: item.USID + item.PLGR,
               employeeId: item.USID,
               employeeName: employeeName,
               workCenter: item.PLGR
            };
         }) || [];
         this.logInfo('Loaded ' + this.employeeWorkCenters.length + ' employee work center connections');
         this.applyFilter();
         this.setBusy(false);
      }, (error) => {
         this.logError('Error loading employee work centers: ' + error);
         this.setBusy(false);
      });
   }

   applyFilter(): void {
      if (!this.filterText) {
         this.filteredEmployeeWorkCenters = [...this.employeeWorkCenters];
      } else {
         const filter = this.filterText.toLowerCase();
         this.filteredEmployeeWorkCenters = this.employeeWorkCenters.filter(item =>
            item.employeeId.toLowerCase().includes(filter) ||
            item.employeeName.toLowerCase().includes(filter) ||
            item.workCenter.toLowerCase().includes(filter)
         );
      }
      this.updateSelectAllState();
   }

   onFilterChange(): void {
      this.applyFilter();
   }

   onEmployeeChange(): void {
      const employee = this.employees.find(e => e.employeeId === this.selectedEmployeeId);
      this.selectedEmployeeName = employee?.employeeName || '';
   }

   onConnectToAllChange(): void {
      if (this.connectToAllWCs) {
         this.selectedWorkCenter = '';
      }
   }

   addEmployeeWorkCenter(): void {
      if (this.connectToAllWCs) {
         if (!this.selectedEmployeeId) {
            this.toastService.showError('Please select an employee to proceed with connection to all work centers.');
            return;
         }
      } else {
         if (!this.selectedEmployeeId || !this.selectedWorkCenter) {
            this.toastService.showError('Please select an employee and work center to proceed with the individual user–work center connection.');
            return;
         }
      }

      this.setBusy(true);

      if (this.connectToAllWCs) {
         this.addAllWorkCenters();
      } else {
         this.addSingleWorkCenter();
      }
   }

   addSingleWorkCenter(): void {
      // Check for duplicates
      const exists = this.employeeWorkCenters.some(ewc =>
         ewc.employeeId === this.selectedEmployeeId && ewc.workCenter === this.selectedWorkCenter
      );

      if (exists) {
         this.toastService.showError('The selected work center is already linked to the employee/user.');
         this.setBusy(false);
         return;
      }

      this.cus204Service.addEmployeeWorkCenter(
         this.userContext.currentCompany,
         this.selectedEmployeeId,
         this.selectedWorkCenter, this.userContext.DIVI

      ).subscribe(() => {
         this.loadEmployeeWorkCenters();
         this.clearForm();
         this.setBusy(false);
         this.toastService.showSuccess(`User ${this.selectedEmployeeId} is now connected to work center ${this.selectedWorkCenter}`);
         this.logInfo('Employee work center connection added successfully');
      }, (error) => {
         this.setBusy(false);
         this.toastService.showError('Failed to connect employee to work center: ' + error);
         this.logError('Error adding employee work center: ' + error);
      });
   }

   addAllWorkCenters(): void {
      let processedCount = 0;
      let totalCount = this.workCenters.length;
      let addedCount = 0;

      if (totalCount === 0) {
         this.setBusy(false);
         this.logInfo('No work centers to connect');
         return;
      }

      this.workCenters.forEach(wc => {
         // Check for duplicates
         const exists = this.employeeWorkCenters.some(ewc =>
            ewc.employeeId === this.selectedEmployeeId && ewc.workCenter === wc.workCenter
         );

         if (!exists) {
            this.cus204Service.addEmployeeWorkCenter(
               this.userContext.currentCompany,
               this.selectedEmployeeId,
               wc.workCenter, this.userContext.DIVI
            ).subscribe(() => {
               addedCount++;
               processedCount++;
               if (processedCount === totalCount) {
                  this.loadEmployeeWorkCenters();
                  this.clearForm();
                  this.setBusy(false);
                  if (addedCount > 0) {
                     this.toastService.showSuccess(`User ${this.selectedEmployeeId} is now connected to all ${addedCount} work centers`);
                  } else {
                     this.toastService.showInfo(`User ${this.selectedEmployeeId} is already connected to all work centers`);
                  }
                  this.logInfo(`Employee connected to ${addedCount} work centers successfully`);
               }
            }, (error) => {
               processedCount++;
               this.logError('Error adding work center ' + wc.workCenter + ': ' + error);
               if (processedCount === totalCount) {
                  this.loadEmployeeWorkCenters();
                  this.clearForm();
                  this.setBusy(false);
               }
            });
         } else {
            processedCount++;
            if (processedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.clearForm();
               this.setBusy(false);
               if (addedCount > 0) {
                  this.toastService.showSuccess(`User ${this.selectedEmployeeId} is now connected to all ${addedCount} work centers`);
               } else {
                  this.toastService.showInfo(`User ${this.selectedEmployeeId} is already connected to all work centers`);
               }
               this.logInfo(`Employee connected to ${addedCount} work centers successfully`);
            }
         }
      });
   }

   onRowSelect(item: EmployeeWorkCenter, checked: boolean): void {
      if (checked) {
         if (!this.selectedConnections.find(c => c.id === item.id)) {
            this.selectedConnections.push(item);
         }
      } else {
         this.selectedConnections = this.selectedConnections.filter(c => c.id !== item.id);
      }
      this.updateSelectAllState();
   }

   clearSelection(): void {
      this.selectedConnections = [];
      this.selectAll = false;
   }

   onSelectAll(checked: boolean): void {
      this.selectAll = checked;
      if (checked) {
         this.selectedConnections = [...this.filteredEmployeeWorkCenters];
      } else {
         this.selectedConnections = [];
      }
   }

   updateSelectAllState(): void {
      if (this.filteredEmployeeWorkCenters.length === 0) {
         this.selectAll = false;
      } else {
         this.selectAll = this.selectedConnections.length === this.filteredEmployeeWorkCenters.length;
      }
   }

   isSelected(item: EmployeeWorkCenter): boolean {
      return this.selectedConnections.some(c => c.id === item.id);
   }

   private handlemessage(message: string) {
      const buttons = [{ text: 'Ok', click: (e, modal) => { modal.close(); } }];
      this.messageService.alert()
         .title('Notification message.')
         .message(message)
         .buttons(buttons)
         .open();
   }

   deleteSelectedConnections(): void {
      const buttons = [{ text: 'Ok', click: (e, modal) => { modal.close(); this.deleteSelectedConnectionsOk(); } }, { text: 'Cancel', click: (e, modal) => { modal.close(); } }];
      this.messageService.alert()
         .title('Notification message.')
         .message("Are you sure you want to delete the selected connections?")
         .buttons(buttons)
         .open();
   }
   deleteSelectedConnectionsOk(): void {
      if (this.selectedConnections.length === 0) {
         return;
      }

      this.setBusy(true);
      let deletedCount = 0;
      const totalCount = this.selectedConnections.length;

      this.selectedConnections.forEach(connection => {
         this.cus204Service.deleteEmployeeWorkCenter(
            this.userContext.currentCompany,
            connection.employeeId,
            connection.workCenter,
            this.userContext.DIVI
         ).subscribe(() => {
            deletedCount++;
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
               this.toastService.showSuccess(`${totalCount} selected ${totalCount === 1 ? 'connection was' : 'connections were'} deleted successfully`);
               this.logInfo(`${totalCount} employee work center connections deleted successfully`);
            }
         }, (error) => {
            deletedCount++;
            this.logError('Error deleting connection: ' + error);
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
               this.toastService.showError('Some selected connections failed to delete');
            }
         });
      });
   }

   deleteFilteredConnections(): void {

      const buttons = [{ text: 'Ok', click: (e, modal) => { modal.close(); this.deleteFilteredConnectionsOk(); } }, { text: 'Cancel', click: (e, modal) => { modal.close(); } }];
      this.messageService.alert()
         .title('Notification message.')
         .message("Are you sure you want to delete the filtered connections?")
         .buttons(buttons)
         .open();
   }
   deleteFilteredConnectionsOk(): void {
      if (this.filteredEmployeeWorkCenters.length === 0) {
         return;
      }

      this.setBusy(true);
      let deletedCount = 0;
      const totalCount = this.filteredEmployeeWorkCenters.length;

      this.filteredEmployeeWorkCenters.forEach(item => {
         this.cus204Service.deleteEmployeeWorkCenter(
            this.userContext.currentCompany,
            item.employeeId,
            item.workCenter,
            this.userContext.DIVI
         ).subscribe(() => {
            deletedCount++;
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
               this.toastService.showSuccess(`${totalCount} filtered ${totalCount === 1 ? 'connection was' : 'connections were'} deleted successfully`);
               this.logInfo(`${totalCount} filtered employee work center connections deleted successfully`);
            }
         }, (error) => {
            deletedCount++;
            this.logError('Error deleting connection for ' + item.employeeId + '-' + item.workCenter + ': ' + error);
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
               this.toastService.showError('Some filtered connections failed to delete');
            }
         });
      });
   }

   deleteAllConnections(): void {

      const buttons = [{ text: 'Ok', click: (e, modal) => { modal.close(); this.deleteAllConnectionsok(); } }, { text: 'Cancel', click: (e, modal) => { modal.close(); } }];
      this.messageService.alert()
         .title('Notification message.')
         .message("Are you sure you want to delete the All connections?")
         .buttons(buttons)
         .open();
   }
   deleteAllConnectionsok(): void {
      if (this.employeeWorkCenters.length === 0) {
         return;
      }

      this.setBusy(true);
      let deletedCount = 0;
      const totalCount = this.employeeWorkCenters.length;

      this.employeeWorkCenters.forEach(item => {
         this.cus204Service.deleteEmployeeWorkCenter(
            this.userContext.currentCompany,
            item.employeeId,
            item.workCenter,
            this.userContext.DIVI
         ).subscribe(() => {
            deletedCount++;
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
               this.toastService.showSuccess(`All ${totalCount} ${totalCount === 1 ? 'connection was' : 'connections were'} deleted successfully`);
               this.logInfo('All employee work center connections deleted successfully');
            }
         }, (error) => {
            deletedCount++;
            this.logError('Error deleting connection for ' + item.employeeId + '-' + item.workCenter + ': ' + error);
            if (deletedCount === totalCount) {
               this.loadEmployeeWorkCenters();
               this.selectedConnections = [];
               this.setBusy(false);
            }
         });
      });
   }

   clearForm(): void {
      this.selectedEmployeeId = '';
      this.selectedEmployeeName = '';
      this.selectedWorkCenter = '';
      this.connectToAllWCs = false;
   }

   testEmployeeAPI(): void {
      this.logInfo('Testing employee API call...');
      this.setBusy(true);
      this.cus204Service.getEmployees(this.userContext.currentCompany, this.userContext.DIVI).subscribe((response: any) => {
         this.setBusy(false);
         this.logInfo('Raw API Response: ' + JSON.stringify(response, null, 2));
         console.log('Employee API Response:', response);
      }, (error) => {
         this.setBusy(false);
         this.logError('Employee API Error: ' + JSON.stringify(error));
         console.error('Employee API Error:', error);
      });
   }

   testWorkCenterAPI(): void {
      this.logInfo('Testing work center API call...');
      this.setBusy(true);
      this.cus204Service.getWorkCenters(this.userContext.currentCompany).subscribe((response: any) => {
         this.setBusy(false);
         this.logInfo('Work Center API Response: ' + JSON.stringify(response, null, 2));
         console.log('Work Center API Response:', response);
      }, (error) => {
         this.setBusy(false);
         this.logError('Work Center API Error: ' + JSON.stringify(error));
         console.error('Work Center API Error:', error);
      });
   }

   private setBusy(isBusy: boolean) {
      this.isBusy = isBusy;
   }
}
