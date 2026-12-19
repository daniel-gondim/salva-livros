package com.salvalivros.backend.controller;

import com.salvalivros.backend.dto.LivroRequest;
import com.salvalivros.backend.dto.LivroResponse;
import com.salvalivros.backend.service.LivroService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;


@RestController
@RequestMapping(value = "/livros")
public class LivroController {

    @Autowired
    LivroService livroService;

    @PostMapping()
    @ResponseStatus(HttpStatus.CREATED)
    public LivroResponse criaLivro(@Valid @RequestBody LivroRequest livroRequest, Authentication autenticacao) {
        return livroService.salvarLivro(livroRequest, autenticacao.getName());
    }

    @GetMapping()
    public List<LivroResponse> listaLivro(Authentication autenticacao) {
        return livroService.obterTodasOsLivros(autenticacao.getName());
    }

    @GetMapping("/{id}")
    public LivroResponse buscaLivroPorId(@PathVariable Long id, Authentication autenticacao) {
        return livroService.obterLivroPorId(id, autenticacao.getName());
    }

    @DeleteMapping("/{id}")
    public LivroResponse deletaLivroPorId(@PathVariable Long id, Authentication autenticacao) {
        return livroService.deletarLivro(id, autenticacao.getName());
    }

    @PutMapping("/{id}")
    public LivroResponse atualizaLivroPorId(@PathVariable Long id, @Valid @RequestBody LivroRequest livroRequest, Authentication autenticacao) {
        return livroService.atualizarLivro(id, livroRequest, autenticacao.getName());
    }
}
