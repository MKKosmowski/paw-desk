import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Entry } from './entry';

describe('Entry', () => {
  let service: Entry;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Entry);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('adds an entry', () => {
    let message = '';

    service.addEntry('Pierwszy wpis', (responseMessage) => {
      message = responseMessage;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/entry');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ title: 'Pierwszy wpis' });
    expect(request.request.withCredentials).toBe(true);

    request.flush({ message: 'Wpis dodano poprawnie' });

    expect(message).toBe('Wpis dodano poprawnie');
  });

  it('gets entries', () => {
    let entries: { title: string }[] = [];

    service.getEntries((responseEntries) => {
      entries = responseEntries;
    }, () => {});

    const request = httpTesting.expectOne('http://localhost:3000/api/entries/');
    expect(request.request.method).toBe('GET');
    request.flush({ entries: [{ title: 'Pierwszy wpis' }] });

    expect(entries).toEqual([{ title: 'Pierwszy wpis' }]);
  });
});
