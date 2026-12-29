type Text = [string, string];
type Question = [string, Text, Text, ...Text[]];
type Group = { id: string; title: Text; questions: Question[] };

export const groups: Group[] = [
  {
    id: "leistungen",
    title: ["Leistungen finden", "Finding services"],
    questions: [
      [
        "suche",
        ["Wie finde ich die passende Verwaltungsleistung?", "How do I find the right service?"],
        [
          "Geben Sie auf der Startseite oder unter „Leistung suchen“ einen Begriff ein, der Ihr Anliegen beschreibt. Das kann beispielsweise „Reisepass“, „Wohngeld“ oder „Gewerbe anmelden“ sein.",
          "On the home page or under “Find a service”, enter a term that describes what you need, such as “passport”, “housing benefit” or “register a business”.",
        ],
        [
          "Alternativ können Sie unter „Leistungen A–Z“ alle verfügbaren Verwaltungsleistungen alphabetisch durchsuchen.",
          "You can also browse all available services alphabetically under “Services A–Z”.",
        ],
      ],
      [
        "keine-treffer",
        [
          "Was kann ich tun, wenn ich keine passende Leistung finde?",
          "What if I cannot find the service I need?",
        ],
        [
          "Versuchen Sie es mit einem anderen Suchbegriff oder einem einzelnen Stichwort. Suchen Sie beispielsweise nach „Umzug“ statt nach „Wohnsitz ummelden“.",
          "Try a different search term or a single keyword. For example, try “Umzug” (moving home) instead of “Wohnsitz ummelden” (registering a change of address).",
        ],
        [
          "Prüfen Sie außerdem, ob Sie den richtigen Ort ausgewählt haben. Das Angebot kann sich von Ort zu Ort unterscheiden.",
          "Check that you have selected the right location. Available services can vary by location.",
        ],
        [
          "Wenn Sie weiterhin keine passende Leistung finden, helfen Ihnen die unten genannten Ansprechstellen weiter.",
          "If you still cannot find the service, see the contact options under “Personal assistance”.",
        ],
      ],
      [
        "unternehmen",
        ["Gibt es auch Leistungen für Unternehmen?", "Are there services for businesses?"],
        [
          "Ja. Das Serviceportal bietet auch Informationen für Unternehmen, Selbstständige und Gründungsinteressierte. Dazu gehören beispielsweise die Anmeldung eines Gewerbes, Genehmigungen und Auskünfte aus öffentlichen Registern.",
          "Yes. The portal also provides information for businesses, self-employed people and anyone starting a business. This includes business registration, permits and information from public registers.",
        ],
        [
          "Über den Bereich „Für Unternehmen“ gelangen Sie zu ausgewählten Themen. Sie können auch die allgemeine Suche oder das alphabetische Verzeichnis nutzen.",
          "Go to “For businesses” for selected topics. You can also use the search or the alphabetical directory.",
        ],
      ],
      [
        "unterschied",
        [
          "Was ist der Unterschied zwischen einer Leistung und einem Onlinedienst?",
          "What is the difference between a public service and an online service?",
        ],
        [
          "Eine Verwaltungsleistung ist eine Aufgabe, die eine Behörde für Sie übernimmt, zum Beispiel die Ausstellung eines Reisepasses.",
          "A public service is something a public authority does for you, such as issuing a passport.",
        ],
        [
          "Ein Onlinedienst ermöglicht es Ihnen, eine Leistung ganz oder teilweise über das Internet zu beantragen oder zu nutzen.",
          "An online service lets you complete some or all of the steps online.",
        ],
        [
          "Nicht jede Verwaltungsleistung ist bereits online verfügbar.",
          "Some public services are not yet available online.",
        ],
      ],
    ],
  },
  {
    id: "ort",
    title: ["Ort und Zuständigkeit", "Location and responsible office"],
    questions: [
      [
        "ortsbezug",
        ["Warum soll ich einen Ort auswählen?", "Why should I select a location?"],
        [
          "Welche Behörde für Ihr Anliegen zuständig ist, hängt häufig vom Ort ab. Auch Antragswege, Gebühren, erforderliche Unterlagen und Öffnungszeiten können sich unterscheiden.",
          "The office responsible for your request often depends on the location. How to apply, fees, required documents and opening hours may also vary.",
        ],
        [
          "Wenn Sie einen Ort auswählen, kann Ihnen das Serviceportal die örtlich passenden Informationen anzeigen.",
          "Select a location to see the relevant local information.",
        ],
      ],
      [
        "ortsbeispiele",
        ["Welchen Ort muss ich auswählen?", "Which location should I select?"],
        ["Das hängt von Ihrem Anliegen ab.", "It depends on what you need."],
      ],
      [
        "ort-wechseln",
        ["Wie kann ich meinen Ort ändern?", "How do I change my location?"],
        [
          "Wählen Sie unterhalb der Hauptnavigation „Ort ändern“. Geben Sie den gewünschten Ort ein oder wählen Sie ihn aus der Liste aus.",
          "Select “Change location” below the main menu. Enter the location or select it from the list.",
        ],
        [
          "Sie können Ihren Ort auch über die Karte auswählen.",
          "You can also choose a location on the map.",
        ],
      ],
      [
        "andere-behoerde",
        [
          "Warum ist eine Behörde außerhalb meines Wohnortes zuständig?",
          "Why is the responsible office outside my town?",
        ],
        [
          "Viele Verwaltungsaufgaben werden zentral für mehrere Gemeinden, einen gesamten Landkreis, ein Bundesland oder bundesweit wahrgenommen.",
          "Some offices provide services for several municipalities, an entire district, a federal state or all of Germany.",
        ],
        [
          "Deshalb kann sich die zuständige Stelle an einem anderen Ort befinden. Prüfen Sie in der Leistungsbeschreibung, ob Sie Ihr Anliegen auch online, schriftlich oder telefonisch erledigen können.",
          "The office responsible may therefore be elsewhere. Check the service description to see if you can also make your request online, in writing or by phone.",
        ],
      ],
      [
        "keine-stelle",
        [
          "Warum wird mir keine zuständige Stelle angezeigt?",
          "Why is no responsible office listed?",
        ],
        [
          "Prüfen Sie zunächst, ob Sie den richtigen Ort ausgewählt haben.",
          "First, check that you have selected the right location.",
        ],
        [
          "In manchen Fällen liegen für eine Leistung noch keine örtlichen Kontaktdaten vor. Das bedeutet nicht, dass die Leistung für Sie nicht verfügbar ist.",
          "Local contact details may be missing for some services. You may still be able to use the service.",
        ],
      ],
    ],
  },
  {
    id: "antraege",
    title: ["Anträge und Onlinedienste", "Applications and online services"],
    questions: [
      [
        "online-antrag",
        ["Wie kann ich einen Antrag online stellen?", "How do I apply online?"],
        [
          "Öffnen Sie die gewünschte Verwaltungsleistung und wählen Sie den passenden Ort aus.",
          "Open the service you need and select the relevant location.",
        ],
        [
          "Wenn ein Onlinedienst verfügbar ist, finden Sie ihn im oberen Bereich der Leistungsbeschreibung. Folgen Sie dem Link und den dortigen Anweisungen.",
          "If an online service is available, you will find it near the top of the service description. Follow the link and the instructions there.",
        ],
        [
          "Informieren Sie sich vorher über die Voraussetzungen, erforderlichen Unterlagen und möglichen Kosten.",
          "Check the requirements, documents and possible fees before you start.",
        ],
      ],
      [
        "weiterleitung",
        [
          "Warum werde ich auf eine andere Internetseite weitergeleitet?",
          "Why am I taken to another website?",
        ],
        [
          "Das Serviceportal bündelt Informationen und Zugänge zu den Angeboten verschiedener Behörden.",
          "This portal brings together information and links to services from different authorities.",
        ],
        [
          "Die eigentliche Antragstellung erfolgt häufig über einen Onlinedienst der zuständigen Behörde oder eines anderen öffentlichen Anbieters.",
          "Applications are often handled through an online service run by the responsible office or another public provider.",
        ],
        [
          "Für die Nutzung des jeweiligen Onlinedienstes gelten dessen Datenschutz- und Nutzungsbedingungen.",
          "The privacy policy and terms of use of that online service apply.",
        ],
      ],
      [
        "nutzerkonto",
        ["Benötige ich ein Nutzerkonto?", "Do I need an account?"],
        [
          "Für die Suche und das Lesen der Informationen im Serviceportal benötigen Sie kein Nutzerkonto.",
          "You can search and read information on this portal without an account.",
        ],
        [
          "Einzelne Onlinedienste können jedoch eine Anmeldung oder einen Identitätsnachweis verlangen. Je nach Verfahren benötigen Sie beispielsweise eine BundID, Mein Unternehmenskonto oder die Online-Ausweisfunktion Ihres Personalausweises.",
          "Some online services require you to sign in or prove your identity. You may need a BundID, Mein Unternehmenskonto or the online identification function of your German ID card.",
        ],
        [
          "Welche Anmeldung erforderlich ist, erfahren Sie im jeweiligen Onlinedienst.",
          "The online service will tell you how to sign in.",
        ],
      ],
      [
        "antragswege",
        [
          "Kann ich einen Antrag auch persönlich oder schriftlich stellen?",
          "Can I apply in person or in writing?",
        ],
        [
          "Bei vielen Verwaltungsleistungen stehen Ihnen mehrere Antragswege zur Verfügung. Einige Verfahren müssen jedoch ausschließlich online oder persönlich durchgeführt werden.",
          "Many services offer several ways to apply. Some only accept applications online or in person.",
        ],
        [
          "Informationen dazu finden Sie in der jeweiligen Leistungsbeschreibung unter „Verfahrensablauf“.",
          "See “Verfahrensablauf” (procedure) in the service description.",
        ],
      ],
      [
        "bearbeitungsstand",
        [
          "Wie erfahre ich den Bearbeitungsstand meines Antrags?",
          "How can I check the status of my application?",
        ],
        [
          "Wenden Sie sich direkt an die Behörde, bei der Sie Ihren Antrag gestellt haben. Halten Sie nach Möglichkeit Ihr Aktenzeichen oder Ihre Antragsnummer bereit.",
          "Contact the office where you applied. Have your reference or application number ready if possible.",
        ],
        [
          "Wenn Sie einen Onlinedienst genutzt haben, prüfen Sie auch Ihre Eingangsbestätigung und gegebenenfalls das Postfach Ihres Nutzerkontos.",
          "If you applied online, check your confirmation of receipt and your account inbox, if available.",
        ],
        [
          "Im Serviceportal selbst können Sie den Bearbeitungsstand eines Antrags nicht einsehen.",
          "You cannot check the status of an application on this portal.",
        ],
      ],
      [
        "online-problem",
        [
          "Was kann ich tun, wenn ein Onlinedienst nicht funktioniert?",
          "What if an online service does not work?",
        ],
        [
          "Wenn sich der Onlinedienst nicht öffnen lässt, versuchen Sie es nach einiger Zeit erneut.",
          "If the service does not open, try again later.",
        ],
        [
          "Tritt das Problem innerhalb des Onlinedienstes auf, nutzen Sie die dort angegebenen Hilfe- und Kontaktmöglichkeiten.",
          "If the problem occurs within the online service, use the help and contact options provided there.",
        ],
        [
          "Wenn bereits der Link im Serviceportal fehlerhaft ist, freuen wir uns über einen Hinweis.",
          "Please let us know if the link on this portal is broken.",
        ],
      ],
      [
        "termin",
        [
          "Kann ich über das Serviceportal einen Termin vereinbaren?",
          "Can I book an appointment through this portal?",
        ],
        [
          "Wenn eine Behörde eine Online-Terminvereinbarung anbietet und diese im Serviceportal hinterlegt ist, finden Sie den entsprechenden Link bei der zuständigen Stelle.",
          "If an office offers online appointments and a booking link is available on this portal, you will find it under the responsible office.",
        ],
        [
          "Andernfalls wenden Sie sich bitte direkt an die Behörde.",
          "Otherwise, please contact the office directly.",
        ],
      ],
    ],
  },
  {
    id: "darstellung",
    title: ["Darstellung und Barrierefreiheit", "Display and accessibility"],
    questions: [
      [
        "einstellungen",
        [
          "Wie kann ich die Darstellung an meine Bedürfnisse anpassen?",
          "How can I adjust the display to suit my needs?",
        ],
        [
          "Über das Symbol für Barrierefreiheit in der Kopfzeile können Sie die Darstellung des Serviceportals individuell anpassen.",
          "Use the accessibility icon in the header to adjust how the portal looks.",
        ],
      ],
      [
        "farbmodus",
        [
          "Wie kann ich zwischen heller und dunkler Darstellung wechseln?",
          "How do I switch between light and dark mode?",
        ],
        [
          "Wählen Sie das Mond- oder Sonnensymbol in der Kopfzeile. Damit wechseln Sie jederzeit zwischen heller und dunkler Darstellung.",
          "Select the moon or sun icon in the header to switch between light and dark mode.",
        ],
      ],
      [
        "tastatur",
        [
          "Kann ich das Serviceportal mit der Tastatur bedienen?",
          "Can I use the portal with a keyboard?",
        ],
        [
          "Sie können mit der Tabulatortaste zwischen Links, Schaltflächen und Eingabefeldern wechseln.",
          "Press Tab to move between links, buttons and input fields.",
        ],
        [
          "Mit der Eingabetaste öffnen Sie einen ausgewählten Link. Schaltflächen können Sie mit der Eingabe- oder Leertaste betätigen. Mit der Escape-Taste schließen Sie geöffnete Dialogfenster.",
          "Press Enter to open a selected link. Use Enter or Space to activate a button. Press Escape to close an open dialog.",
        ],
      ],
      [
        "sprache",
        ["Wie kann ich die Sprache ändern?", "How do I change the language?"],
        [
          "Wählen Sie das Weltkugel-Symbol in der Kopfzeile, um zwischen Deutsch und Englisch zu wechseln.",
          "Select the globe icon in the header to switch between German and English.",
        ],
        [
          "Englische Leistungsinformationen erscheinen, soweit sie verfügbar sind. Örtliche Ergänzungen und Kontaktdaten können auf Deutsch bleiben. Auch externe Onlinedienste können andere Sprachen anbieten als das Serviceportal.",
          "English service descriptions are shown where available. Local information and contact details may remain in German. External online services may offer different languages.",
        ],
      ],
      [
        "barriere-melden",
        ["Wie kann ich eine Barriere melden?", "How can I report an accessibility issue?"],
        [
          "Wenn Sie Inhalte nicht erreichen, Informationen nicht lesen oder eine Funktion nicht bedienen können, teilen Sie uns dies bitte mit.",
          "Please let us know if you cannot reach or read information or use a feature.",
        ],
        [
          "Beschreiben Sie möglichst genau, auf welcher Seite und bei welchem Schritt die Barriere aufgetreten ist.",
          "Tell us which page you were on and what you were trying to do when you encountered the issue.",
        ],
      ],
    ],
  },
  {
    id: "portal",
    title: ["Über das Serviceportal", "About the portal"],
    questions: [
      [
        "angebot",
        ["Was bietet das Serviceportal?", "What does the portal offer?"],
        [
          "Hier finden Sie Informationen zu Verwaltungsleistungen, Voraussetzungen, erforderlichen Unterlagen, Kosten und Fristen. Außerdem gelangen Sie zu den zuständigen Behörden, Formularen und verfügbaren Onlinediensten.",
          "Find information about public services, requirements, documents, fees and deadlines. You can also find the responsible offices, forms and available online services.",
        ],
      ],
      [
        "datenquelle",
        ["Woher stammen die Informationen?", "Where does the information come from?"],
        [
          "Die Informationen zu Verwaltungsleistungen und zuständigen Stellen stammen aus dem Bürger- und Unternehmensservice Brandenburg (BUS-BB).",
          "Information about public services and the responsible offices comes from the Bürger- und Unternehmensservice Brandenburg (BUS-BB), the information service for residents and businesses in Brandenburg.",
        ],
        [
          "Dort stellen die verantwortlichen Behörden Informationen zu ihren Leistungen und Kontaktmöglichkeiten bereit. Das Serviceportal führt diese Informationen für den ausgewählten Ort zusammen.",
          "The responsible authorities provide service descriptions and contact details there. This portal brings that information together for your selected location.",
        ],
      ],
      [
        "aktualitaet",
        ["Wie aktuell sind die Informationen?", "How up to date is the information?"],
        [
          "Das Serviceportal ruft die Informationen aus dem Bürger- und Unternehmensservice Brandenburg ab. Die fachlich verantwortlichen Stellen pflegen und aktualisieren die Inhalte.",
          "The portal retrieves information from the Bürger- und Unternehmensservice Brandenburg. The responsible offices maintain and update the content.",
        ],
        [
          "Sofern verfügbar, finden Sie am Ende einer Leistungsbeschreibung Angaben zur fachlichen Freigabe und zum Zeitpunkt der letzten Aktualisierung.",
          "Where available, you can find details of approval and the last update at the end of the service description.",
        ],
      ],
      [
        "teilen",
        [
          "Wie kann ich eine Leistung speichern oder weitergeben?",
          "How do I save or share a service?",
        ],
        [
          "Wählen Sie in der Leistungsbeschreibung „Direktlink kopieren“. Anschließend können Sie den Link beispielsweise in eine E-Mail oder Nachricht einfügen.",
          "Select “Copy direct link” in the service description. You can then paste the link into an email or message.",
        ],
        [
          "Der Link enthält auch den ausgewählten Ort. So können andere Personen dieselben örtlichen Informationen aufrufen.",
          "The link includes the selected location so others can see the same local information.",
        ],
        [
          "Sie können die Seite außerdem als Lesezeichen in Ihrem Browser speichern.",
          "You can also bookmark the page in your browser.",
        ],
      ],
      [
        "datenschutz",
        ["Was passiert mit meinen persönlichen Daten?", "What happens to my personal data?"],
        [
          "Sie können das Serviceportal ohne Anmeldung nutzen. Für die Suche nach Verwaltungsleistungen müssen Sie keine persönlichen Angaben wie Ihren Namen oder Ihre Anschrift eingeben.",
          "You can use this portal without signing in. You do not need to enter personal details such as your name or address to search for services.",
        ],
        [
          "Wenn Sie einen externen Onlinedienst aufrufen, gelten die Datenschutzbestimmungen des jeweiligen Anbieters.",
          "When you open an external online service, the provider’s privacy policy applies.",
        ],
        [
          "Weitere Informationen zum Umgang mit Ihren Daten finden Sie in den Datenschutzhinweisen.",
          "See the privacy notice for more information about how your data is handled.",
        ],
      ],
    ],
  },
];
