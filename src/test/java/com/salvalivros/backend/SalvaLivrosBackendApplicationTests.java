package com.salvalivros.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class SalvaLivrosBackendApplicationTests {

	@Value("${spring.datasource.url}")
	String urlDoBanco;

	@Test
	void contextLoads() {
	}

	// Os testes apagam tabelas: se este falhar, a trava do banco de testes parou de valer.
	@Test
	void deveUsarSempreOBancoDeTestes() {
		assertEquals(BancoDeTestesInitializer.URL_DO_BANCO_DE_TESTES, urlDoBanco);
	}

}
