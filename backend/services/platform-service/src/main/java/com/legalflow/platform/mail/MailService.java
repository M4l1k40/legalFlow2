package com.legalflow.platform.mail;

import com.legalflow.platform.config.PlatformProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/** Envoi d'e-mails de la plateforme. Un échec d'envoi est journalisé mais ne fait jamais échouer l'opération métier. */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender mailSender;
    private final PlatformProperties properties;

    public MailService(JavaMailSender mailSender, PlatformProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    /** @return {@code true} si le message a été remis au serveur SMTP */
    public boolean send(String to, MailTemplates.Mail mail) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(properties.getMailFrom());
            message.setTo(to);
            message.setSubject(mail.subject());
            message.setText(mail.body());
            mailSender.send(message);
            return true;
        } catch (MailException exception) {
            log.warn("Could not send email to {}: {}", to, exception.getMessage());
            return false;
        }
    }
}
