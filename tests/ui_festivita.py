# -*- coding: utf-8 -*-
"""Test UI per la sezione Festivita (fase 1)."""
def prova(page, ROOT, check, SHOTS):
    page.goto(ROOT + "/#/festivita")
    page.wait_for_timeout(1500)
    check("view festivita presente", page.locator("#view-festivita").count() > 0)
    check("albero presente", page.locator(".fest-tree").count() > 0)
    check("tombola presente (se periodo natale) o panel", page.locator("#fest-panel").count() > 0)
