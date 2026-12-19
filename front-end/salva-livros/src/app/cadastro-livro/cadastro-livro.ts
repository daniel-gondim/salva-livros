import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LivroService } from '../services/livro.service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-cadastro-livro',
  styleUrl: './cadastro-livro.scss',
  templateUrl: './cadastro-livro.html',
})
export class CadastroLivro implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly livroService = inject(LivroService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly form = this.fb.nonNullable.group({
    titulo: ['', Validators.required],
    autor: ['', Validators.required],
    categoria: ['', Validators.required],
    editora: [''],
    isbn: [''],
  });

  protected readonly carregando = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  private livroId: number | null = null;

  protected get modoEdicao(): boolean {
    return this.livroId !== null;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.livroId = Number(idParam);
    this.carregando.set(true);
    this.livroService.buscarPorId(this.livroId).subscribe({
      next: (livro) => {
        this.form.patchValue({ ...livro, editora: livro.editora ?? '', isbn: livro.isbn ?? '' });
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Livro não encontrado.');
        this.carregando.set(false);
      },
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.erro.set(null);
    this.salvando.set(true);
    const livroRequest = this.form.getRawValue();

    const operacao =
      this.livroId === null
        ? this.livroService.criar(livroRequest)
        : this.livroService.atualizar(this.livroId, livroRequest);

    operacao.subscribe({
      next: () =>
        this.router.navigate(['/catalogo'], {
          state: { mensagem: this.modoEdicao ? 'Livro atualizado.' : 'Livro cadastrado.' },
        }),
      error: (erro: HttpErrorResponse) => {
        this.erro.set(
          erro.status === 409
            ? 'Já existe um livro com esse ISBN.'
            : 'Não foi possível salvar. Verifique os campos obrigatórios.',
        );
        this.salvando.set(false);
      },
    });
  }
}
