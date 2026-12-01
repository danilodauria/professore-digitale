# -*- coding: utf-8 -*-
"""Test UI per la sezione Festivita (calendario, tombola, cartelle digitali)."""
def prova(page, ROOT, check, SHOTS):
    page.goto(ROOT + "/#/festivita")
    page.wait_for_timeout(1200)
    check("view festivita presente", page.locator("#view-festivita").count() > 0)
    check("albero presente", page.locator(".fest-tree").count() > 0)

    # il costume del Professore segue il calendario: la classe su <html> deve
    # corrispondere alla festa restituita da PD.festaOggi()
    ok = page.evaluate("""() => {
        var f = (window.PD && PD.festaOggi) ? PD.festaOggi() : null;
        var c = document.documentElement.className;
        return f ? c.indexOf('costume-' + f.id) >= 0
                 : c.indexOf('costume-') < 0;
    }""")
    check("costume del Professore coerente con il calendario", ok)

    # apre il ramo di Dicembre senza dipendere dal mese in cui gira il test
    page.evaluate("""() => {
        var voce = document.querySelector('.fest-item[data-festa="natale"]');
        if (voce) {
            var ramo = voce.closest('.fest-children');
            if (ramo) ramo.classList.add('open');
        }
    }""")
    page.click('.fest-item[data-festa="natale"]')
    page.wait_for_selector("#fest-tombola", timeout=8000)
    check("cartellone della tombola", page.locator(".fest-tabellone").count() > 0)
    check("novanta numeri nel cartellone", page.locator(".fest-num").count() == 90)
    check("ultimo numero in evidenza", page.locator(".fest-palla").count() == 1)
    check("pulsante estrai", page.locator("#fest-estrai").count() == 1)
    check("pulsante stampa cartelle", page.locator("#fest-stampa").count() == 1)
    check("pannello cartelle sui telefoni", page.locator(".fest-digitale").count() > 0)
    page.screenshot(path=SHOTS + "/18-festivita-tombola.png", full_page=True)
