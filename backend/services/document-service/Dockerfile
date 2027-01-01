FROM maven:3.10.2-eclipse-temurin-27 AS build
WORKDIR /workspace

# Build and install the shared legalflow-events library
COPY --from=events . /events
RUN mvn -q -DskipTests -f /events/pom.xml install

# Build document-service
COPY pom.xml ./
RUN mvn -q -DskipTests dependency:go-offline

COPY src ./src
RUN mvn -q -DskipTests package

# Runtime image
FROM eclipse-temurin:21-jre-noble
WORKDIR /app
# Apply pending OS security updates on top of the base image.
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* && rm -f /usr/bin/pebble

RUN groupadd --system app && useradd --system --gid app --no-create-home app \
    && mkdir -p /data/documents && chown app:app /data/documents

COPY --from=build /workspace/target/document-service-0.0.1-SNAPSHOT.jar /app/app.jar

USER app
EXPOSE 8085

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
