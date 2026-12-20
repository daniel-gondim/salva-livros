package com.salvalivros.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// O Angular roda no navegador e cuida destas rotas. Quando alguém abre ou recarrega uma delas,
// o servidor precisa devolver o index.html em vez de um 404. Ao criar uma rota nova no
// app.routes.ts, inclua-a aqui.
@Configuration
public class SpaConfig implements WebMvcConfigurer {

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addViewController("/login").setViewName("forward:/index.html");
        registry.addViewController("/catalogo").setViewName("forward:/index.html");
        registry.addViewController("/catalogo/**").setViewName("forward:/index.html");
    }
}
