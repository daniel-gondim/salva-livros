import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = this.fb.nonNullable.group({
    login: ['', Validators.required],
    senha: ['', Validators.required],
  });

  protected readonly entrando = signal(false);
  protected readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    // Quem já tem sessão não precisa ver o login; e, para quem não tem, a consulta
    // traz o cookie XSRF-TOKEN necessário para o envio do formulário.
    this.auth.verificarSessao().subscribe((logado) => {
      if (logado) {
        this.router.navigate(['/catalogo']);
      }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.erro.set(null);
    this.entrando.set(true);
    const { login, senha } = this.form.getRawValue();

    this.auth.login(login, senha).subscribe({
      next: () => this.router.navigate(['/catalogo']),
      error: (erro: HttpErrorResponse) => {
        this.erro.set(
          erro.status === 401 ? 'Login ou senha inválidos.' : 'Não foi possível entrar. Tente novamente.',
        );
        this.entrando.set(false);
      },
    });
  }
}
