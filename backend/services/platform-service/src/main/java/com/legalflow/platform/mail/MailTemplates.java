package com.legalflow.platform.mail;

/** Textes des e-mails de la plateforme, en français et en arabe (l'anglais retombe sur le français). */
public final class MailTemplates {

    private MailTemplates() {
    }

    public record Mail(String subject, String body) {
    }

    private static boolean arabic(String locale) {
        return "ar".equalsIgnoreCase(locale);
    }

    public static Mail applicationReceived(String locale, String adminName, String firmName) {
        if (arabic(locale)) {
            return new Mail("LegalFlow — تم استلام طلب تسجيل مكتبكم",
                    "مرحباً " + adminName + "،\n\nلقد استلمنا طلب تسجيل مكتب «" + firmName + "». سيقوم فريقنا بالتحقق من وثائق الترخيص "
                            + "وسنعلمكم بالنتيجة عبر هذا البريد الإلكتروني.\n\nفريق LegalFlow");
        }
        return new Mail("LegalFlow — Votre demande d’inscription a bien été reçue",
                "Bonjour " + adminName + ",\n\nNous avons bien reçu la demande d’inscription du cabinet « " + firmName + " ». "
                        + "Notre équipe vérifie vos justificatifs d’exercice ; vous serez informé(e) de la décision par e-mail.\n\n"
                        + "L’équipe LegalFlow");
    }

    public static Mail applicationRejected(String locale, String adminName, String firmName, String reason) {
        String detail = reason == null || reason.isBlank() ? "" : reason;
        if (arabic(locale)) {
            return new Mail("LegalFlow — بخصوص طلب تسجيل مكتبكم",
                    "مرحباً " + adminName + "،\n\nنأسف، لم نتمكن من قبول طلب تسجيل مكتب «" + firmName + "» في الوقت الحالي.\n\n"
                            + (detail.isEmpty() ? "" : "السبب: " + detail + "\n\n")
                            + "يمكنكم تقديم طلب جديد بعد استكمال المعلومات أو الوثائق المطلوبة.\n\nفريق LegalFlow");
        }
        return new Mail("LegalFlow — Suite donnée à votre demande d’inscription",
                "Bonjour " + adminName + ",\n\nNous ne pouvons malheureusement pas valider pour le moment l’inscription du cabinet « "
                        + firmName + " ».\n\n" + (detail.isEmpty() ? "" : "Motif : " + detail + "\n\n")
                        + "Vous pouvez déposer une nouvelle demande une fois les informations ou justificatifs complétés.\n\nL’équipe LegalFlow");
    }

    public static Mail requestAccepted(String locale, String clientName, String firmName) {
        if (arabic(locale)) {
            return new Mail("LegalFlow — تم قبول طلبكم",
                    "مرحباً " + clientName + "،\n\nقبل مكتب «" + firmName + "» طلبكم. تم فتح فضائكم لدى المكتب؛ "
                            + "سجلوا الخروج ثم الدخول من جديد للوصول إليه.\n\nفريق LegalFlow");
        }
        return new Mail("LegalFlow — Votre demande a été acceptée",
                "Bonjour " + clientName + ",\n\nLe cabinet « " + firmName + " » a accepté votre demande. Votre espace client est ouvert : "
                        + "déconnectez-vous puis reconnectez-vous pour y accéder.\n\nL’équipe LegalFlow");
    }

    public static Mail requestDeclined(String locale, String clientName, String firmName, String note) {
        String detail = note == null || note.isBlank() ? "" : note;
        if (arabic(locale)) {
            return new Mail("LegalFlow — بخصوص طلبكم",
                    "مرحباً " + clientName + "،\n\nلم يتمكن مكتب «" + firmName + "» من قبول طلبكم.\n\n"
                            + (detail.isEmpty() ? "" : "ملاحظة المكتب: " + detail + "\n\n")
                            + "يمكنكم مراسلة مكتب آخر من الدليل.\n\nفريق LegalFlow");
        }
        return new Mail("LegalFlow — Suite donnée à votre demande",
                "Bonjour " + clientName + ",\n\nLe cabinet « " + firmName + " » ne peut pas donner suite à votre demande.\n\n"
                        + (detail.isEmpty() ? "" : "Message du cabinet : " + detail + "\n\n")
                        + "Vous pouvez solliciter un autre cabinet depuis l’annuaire.\n\nL’équipe LegalFlow");
    }
}
