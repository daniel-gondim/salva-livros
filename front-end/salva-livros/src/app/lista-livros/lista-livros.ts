import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Livro } from '../models/livro.model';
import { LivroService } from '../services/livro.service';

@Component({
  imports: [RouterLink],
  selector: 'app-lista-livros',
  styleUrl: './lista-livros.scss',
  templateUrl: './lista-livros.html',
})
export class ListaLivros implements OnInit {
  private readonly livroService = inject(LivroService);

  protected readonly livros = signal<Livro[]>([]);
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);

  ngOnInit(): void {
    this.carregarLivros();
  }

  private carregarLivros(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.livroService.listar().subscribe({
      next: (livros) => {
        this.livros.set(livros);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Erro ao carregar livros.');
        this.carregando.set(false);
      },
    });
  }

  excluir(livro: Livro): void {
    if (!confirm(`Excluir "${livro.titulo}"?`)) {
      return;
    }

    this.livroService.excluir(livro.id).subscribe({
      next: () => this.livros.update((livros) => livros.filter((l) => l.id !== livro.id)),
      error: () => this.erro.set('Erro ao excluir o livro.'),
    });
  }
}
