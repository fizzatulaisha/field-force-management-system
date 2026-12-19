import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class RequestIdService {

  generateRequestId(): string {
    return crypto.randomUUID();
  }

}