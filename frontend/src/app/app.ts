import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  uczniowie: any[] = [];

  http = inject(HttpClient);

  ngOnInit(): void {
    this.http.get<any>('/assets/dane.json').subscribe((data) => {
      this.uczniowie = data.uczniowie;
    });
  }
}
