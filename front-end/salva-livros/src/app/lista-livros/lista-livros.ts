import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
  protected readonly mensagem = signal<string | null>(null);
  protected readonly termoBusca = signal('');

  protected readonly livrosFiltrados = computed(() => {
    const termo = this.normalizar(this.termoBusca().trim());
    if (!termo) {
      return this.livros();
    }
    return this.livros().filter((livro) =>
      [livro.titulo, livro.autor, livro.categoria].some((campo) =>
        this.normalizar(campo).includes(termo),
      ),
    );
  });

  ngOnInit(): void {
    // Mensagem enviada pelo formulário ao voltar para a lista (ex.: "Livro cadastrado.").
    this.mensagem.set(history.state?.mensagem ?? null);
    this.carregarLivros();
  }

  // Ignora maiúsculas e acentos na busca: "historia" encontra "História".
  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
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
      next: () => {
        this.livros.update((livros) => livros.filter((l) => l.id !== livro.id));
        this.mensagem.set(`"${livro.titulo}" foi excluído.`);
      },
      error: () => this.erro.set('Erro ao excluir o livro.'),
    });
  }
}
