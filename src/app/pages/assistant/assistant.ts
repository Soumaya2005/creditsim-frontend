import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './assistant.html',
  styleUrls: ['./assistant.css'],
})
export class AssistantComponent {
  question = '';
  messages: { from: 'user' | 'bot'; text: string }[] = [];
  loading = false;

  constructor(private api: ApiService) {}

  ask() {
    if (!this.question.trim() || this.loading) return;
    const q = this.question;
    this.messages.push({ from: 'user', text: q });
    this.question = '';
    this.loading = true;

    this.api.askAssistant(q).subscribe({
      next: (res) => {
        this.messages.push({ from: 'bot', text: res.answer });
        this.loading = false;
      },
      error: () => {
        this.messages.push({ from: 'bot', text: "Erreur : impossible de contacter l'IA." });
        this.loading = false;
      },
    });
  }
}
