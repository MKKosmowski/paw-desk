- logowanie:
• Sesja ma maksymalny czas życia 1 godziny ( maxAge ), ale nie ma refresh tokena ani mechanizmu odświeżania.
  • Przy aktywności użytkownika sesja zasadniczo nie jest przedłużana, więc po wygaśnięciu ciasteczka użytkownik może zostać wylogowany mimo wykonywania operacji.
  • Nie ma globalnego interceptora reagującego na  401 ; interfejs może przez chwilę uważać użytkownika za zalogowanego, dopóki nie nastąpi ponowne sprawdzenie sesji lub przejście przez guard.
  • Dane użytkownika i jego rola są przechowywane w sesji, więc zmiana/usunięcie konta nie musi natychmiast unieważnić już istniejącej sesji.

- seed i inne wymagania

- nginx i całe security