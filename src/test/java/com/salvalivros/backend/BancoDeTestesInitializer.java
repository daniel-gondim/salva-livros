package com.salvalivros.backend;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.MapPropertySource;

import java.util.Map;

// Os testes de repository apagam as tabelas livro e usuario. Este inicializador é aplicado pelo
// Spring a todo teste que sobe o contexto (registrado em META-INF/spring.factories, sem anotar
// classe nenhuma) e fixa o banco descartável, com prioridade sobre DB_URL, variáveis de ambiente
// e o application.properties. Assim a trava vale no Gradle e na IDE, e também para testes futuros.
public class BancoDeTestesInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    public static final String URL_DO_BANCO_DE_TESTES = "jdbc:postgresql://localhost:5432/salvalivros_test";

    @Override
    public void initialize(ConfigurableApplicationContext contexto) {
        contexto.getEnvironment().getPropertySources().addFirst(
                new MapPropertySource("bancoDeTestes", Map.of("spring.datasource.url", URL_DO_BANCO_DE_TESTES)));
    }
}
