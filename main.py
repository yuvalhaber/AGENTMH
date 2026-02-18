#!/usr/bin/env python3
"""
סזורה - מערכת סוכני שיווק
Sezura Marketing Agent System

נקודת כניסה ראשית - ממשק CLI ליצירת תוכן שיווקי
"""

import os
import sys
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv
from rich.console import Console
from rich.panel import Panel
from rich.prompt import Prompt, IntPrompt
from rich.table import Table
from rich.markdown import Markdown

from agents.content_creator import ContentCreatorAgent

load_dotenv()
console = Console()

BANNER = """
╔══════════════════════════════════════════════════╗
║         🚀 סזורה - מערכת שיווק AI 🚀            ║
║     Sezura AI Marketing Agent System             ║
╚══════════════════════════════════════════════════╝
"""


def check_api_key():
    if not os.environ.get("ANTHROPIC_API_KEY"):
        console.print(
            Panel(
                "[bold red]שגיאה: לא נמצא מפתח API של Anthropic[/]\n\n"
                "הגדר את המפתח באחת מהדרכים:\n"
                "1. צור קובץ .env עם ANTHROPIC_API_KEY=your-key\n"
                "2. הגדר משתנה סביבה: export ANTHROPIC_API_KEY=your-key",
                title="⚠️ הגדרת API",
            )
        )
        sys.exit(1)


def show_menu():
    table = Table(title="תפריט ראשי", show_header=False, border_style="cyan")
    table.add_column("מספר", style="bold cyan", width=6)
    table.add_column("פעולה", style="white")

    table.add_row("1", "📝 יצירת תוכן שיווקי")
    table.add_row("2", "💡 סיעור מוחות - רעיונות לתוכן")
    table.add_row("3", "🔄 התאמת תוכן לפלטפורמה אחרת")
    table.add_row("4", "📋 הצג סוגי תוכן ופלטפורמות")
    table.add_row("0", "🚪 יציאה")

    console.print(table)


def select_from_list(items: list[str], title: str) -> str:
    table = Table(title=title, show_header=False, border_style="green")
    table.add_column("מספר", style="bold green", width=6)
    table.add_column("אפשרות", style="white")

    for i, item in enumerate(items, 1):
        table.add_row(str(i), item)

    console.print(table)
    choice = IntPrompt.ask("בחר מספר", default=1)
    if 1 <= choice <= len(items):
        return items[choice - 1]
    return items[0]


def save_content(content: str, content_type: str):
    output_dir = Path("output")
    output_dir.mkdir(exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_type = content_type.replace(" ", "_")
    filename = output_dir / f"{safe_type}_{timestamp}.md"
    filename.write_text(content, encoding="utf-8")
    console.print(f"\n[green]✅ התוכן נשמר בקובץ: {filename}[/]")


def action_create_content(agent: ContentCreatorAgent):
    console.print("\n[bold cyan]📝 יצירת תוכן שיווקי חדש[/]\n")

    content_type = select_from_list(agent.list_content_types(), "סוג תוכן")
    platform = select_from_list(agent.list_platforms(), "פלטפורמה")
    topic = Prompt.ask("📌 נושא התוכן")
    extra = Prompt.ask("💬 הנחיות נוספות (אופציונלי)", default="")

    console.print("\n[yellow]⏳ יוצר תוכן... אנא המתן[/]\n")

    content = agent.create_content(content_type, topic, platform, extra)

    console.print(Panel(Markdown(content), title=f"📄 {content_type} - {platform}", border_style="green"))

    if Prompt.ask("\nלשמור את התוכן?", choices=["כן", "לא"], default="כן") == "כן":
        save_content(content, content_type)


def action_brainstorm(agent: ContentCreatorAgent):
    console.print("\n[bold cyan]💡 סיעור מוחות[/]\n")

    topic = Prompt.ask("📌 נושא לסיעור מוחות")
    count = IntPrompt.ask("כמה רעיונות?", default=5)

    console.print("\n[yellow]⏳ חושב על רעיונות... אנא המתן[/]\n")

    ideas = agent.brainstorm_ideas(topic, count)

    console.print(Panel(Markdown(ideas), title="💡 רעיונות לתוכן", border_style="yellow"))

    if Prompt.ask("\nלשמור את הרעיונות?", choices=["כן", "לא"], default="כן") == "כן":
        save_content(ideas, "brainstorm")


def action_adapt_content(agent: ContentCreatorAgent):
    console.print("\n[bold cyan]🔄 התאמת תוכן לפלטפורמה[/]\n")

    console.print("הדבק את התוכן המקורי (סיים עם שורה ריקה):")
    lines = []
    while True:
        line = input()
        if line == "":
            break
        lines.append(line)
    original = "\n".join(lines)

    if not original.strip():
        console.print("[red]לא הוזן תוכן[/]")
        return

    platform = select_from_list(agent.list_platforms(), "פלטפורמת יעד")

    console.print("\n[yellow]⏳ מתאים תוכן... אנא המתן[/]\n")

    adapted = agent.adapt_content(original, platform)

    console.print(Panel(Markdown(adapted), title=f"🔄 תוכן מותאם ל-{platform}", border_style="blue"))

    if Prompt.ask("\nלשמור?", choices=["כן", "לא"], default="כן") == "כן":
        save_content(adapted, f"adapted_{platform}")


def action_show_info(agent: ContentCreatorAgent):
    table = Table(title="סוגי תוכן זמינים", border_style="cyan")
    table.add_column("סוג", style="white")
    for ct in agent.list_content_types():
        table.add_row(ct)
    console.print(table)

    table2 = Table(title="פלטפורמות", border_style="green")
    table2.add_column("פלטפורמה", style="white")
    for p in agent.list_platforms():
        table2.add_row(p)
    console.print(table2)


def main():
    console.print(BANNER, style="bold cyan")
    check_api_key()

    agent = ContentCreatorAgent()
    console.print("[green]✅ סוכן יצירת התוכן מוכן לעבודה![/]\n")

    actions = {
        "1": action_create_content,
        "2": action_brainstorm,
        "3": action_adapt_content,
        "4": action_show_info,
    }

    while True:
        show_menu()
        choice = Prompt.ask("\nבחר פעולה", default="1")

        if choice == "0":
            console.print("\n[cyan]👋 להתראות! צוות סזורה[/]")
            break

        action = actions.get(choice)
        if action:
            try:
                action(agent)
            except KeyboardInterrupt:
                console.print("\n[yellow]⏹ פעולה בוטלה[/]")
            except anthropic.APIError as e:
                console.print(f"\n[red]שגיאת API: {e}[/]")
        else:
            console.print("[red]בחירה לא חוקית[/]")

        console.print()


if __name__ == "__main__":
    main()
