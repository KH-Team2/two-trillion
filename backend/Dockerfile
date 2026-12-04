# [추가 12/02 · 이우진] Spring Boot 시연용 이미지 (빌드: Maven + JDK 17 → 실행: JRE 17)
# mvnw 대신 Maven 이미지 사용: 윈도우에서 받은 mvnw 는 줄바꿈(CRLF) 때문에 리눅스 컨테이너에서 실행이 안 될 수 있음
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
ENV TZ=Asia/Seoul
COPY --from=build /src/target/*.jar app.jar
EXPOSE 8080
# WORKDIR(/app) 의 .env 를 Spring 이 읽음 → docker-compose 에서 backend/.env 를 /app/.env 로 연결
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
