# Imagem única de produção: o Angular compilado vai dentro do jar do Spring Boot,
# que serve a tela e a API na mesma porta (sem CORS e sem proxy).

# 1) Compila o frontend
FROM node:24-slim AS frontend
WORKDIR /app
COPY front-end/salva-livros/package.json front-end/salva-livros/package-lock.json ./
RUN npm ci
COPY front-end/salva-livros/ ./
RUN npm run build

# 2) Compila o backend, com o frontend como conteúdo estático
FROM eclipse-temurin:17-jdk AS backend
WORKDIR /app
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN ./gradlew --no-daemon dependencies > /dev/null
COPY src src
COPY --from=frontend /app/dist/salva-livros/browser src/main/resources/static
RUN ./gradlew --no-daemon bootJar -x test

# 3) Imagem final, só com o Java e o jar
FROM eclipse-temurin:17-jre
RUN useradd --system --create-home app
USER app
WORKDIR /home/app
COPY --from=backend /app/build/libs/app.jar app.jar
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
# DB_URL, DB_USERNAME e DB_PASSWORD vêm do ambiente; PORT, se existir, define a porta.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
