package com.legalflow.platform.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class RestClientConfiguration {

    private static SimpleClientHttpRequestFactory factory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(10));
        return factory;
    }

    @Bean("keycloakRestClient")
    RestClient keycloakRestClient(KeycloakProperties properties) {
        return RestClient.builder().baseUrl(properties.baseUrl()).requestFactory(factory()).build();
    }

    @Bean("clientServiceRestClient")
    RestClient clientServiceRestClient(@Value("${CLIENT_SERVICE_URL:http://client-service:8081}") String baseUrl) {
        return RestClient.builder().baseUrl(baseUrl).requestFactory(factory()).build();
    }
}
