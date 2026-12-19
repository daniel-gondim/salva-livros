package com.salvalivros.backend.controller;

import com.salvalivros.backend.dto.LoginRequest;
import com.salvalivros.backend.dto.UsuarioResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

// O logout fica por conta do Spring Security (POST /auth/logout, veja SecurityConfig).
// Fora do contexto web (comando de criar usuário) não há AuthenticationManager nem o que autenticar.
@ConditionalOnWebApplication
@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    private final SecurityContextHolderStrategy securityContextHolderStrategy = SecurityContextHolder.getContextHolderStrategy();
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();

    @PostMapping("/login")
    public UsuarioResponse login(@Valid @RequestBody LoginRequest loginRequest,
                                 HttpServletRequest request, HttpServletResponse response) {
        Authentication autenticacao;
        try {
            autenticacao = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(loginRequest.getLogin(), loginRequest.getSenha()));
        } catch (AuthenticationException e) {
            // Mesma resposta para login inexistente e senha errada: não revela quais logins existem.
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Login ou senha inválidos");
        }

        // Troca o id de uma sessão anterior para impedir fixação de sessão.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext contexto = securityContextHolderStrategy.createEmptyContext();
        contexto.setAuthentication(autenticacao);
        securityContextHolderStrategy.setContext(contexto);
        securityContextRepository.saveContext(contexto, request, response);

        return new UsuarioResponse(autenticacao.getName());
    }

    @GetMapping("/eu")
    public UsuarioResponse usuarioLogado(Authentication autenticacao) {
        return new UsuarioResponse(autenticacao.getName());
    }
}
