# ---- build -------------------------------------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q clean package -DskipTests

# ---- runtime -----------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S ratvic && adduser -S ratvic -G ratvic \
    && mkdir -p /var/ratvic/documents && chown -R ratvic:ratvic /var/ratvic
USER ratvic
WORKDIR /app
COPY --from=build /build/target/ratvic-api-1.0.0.jar app.jar
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080
# Liveness only: the container is healthy when the process serves HTTP. Database and cache
# state are reported on /actuator/health and gated by the platform's readiness check.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health/liveness | grep -q '"status":"UP"' || exit 1
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
