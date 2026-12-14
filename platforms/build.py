"""Build the portable Rime package from the same UTF-8 dictionaries as the web app."""

from pathlib import Path
from string import Template
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
RIME = HERE / 'rime'
ENGINE = HERE.parent / 'engine'

MODES = {
    'pinyin': {
        'title': '拼音',
        'translator': 'script_translator',
        'spelling_rules': "  algebra:\n    - 'abbrev/^([a-z]).+$/$1/'\n",
        'translation_rules': '  enable_user_dict: true\n',
    },
    'wubi86': {
        'title': '五笔86',
        'translator': 'table_translator',
        'spelling_rules': '  max_code_length: 4\n',
        'translation_rules': '  enable_sentence: false\n  enable_user_dict: true\n',
    },
}

# RGB values match the four web skins. Squirrel, Weasel, and Hamster read BGR.
PALETTES = {
    'bamboo': ('青竹', 'F0F3DB', 'FAFBF2', '354C40', '56744F', 'FFFFFF'),
    'dusk': ('暮山', 'E8E1EE', 'F8F5FB', '50465B', '796589', 'FFFFFF'),
    'peach': ('杏桃', 'F8EADD', 'FFF9F3', '694C44', '9C6256', 'FFFFFF'),
    'ink': ('墨夜', '303646', '3C4352', 'F0EDE4', 'D3C5A1', '303646'),
}


def bgr(rgb):
    return '0x' + rgb[4:6] + rgb[2:4] + rgb[0:2]


def colors(lines, indent, groups, encode):
    for value, fields in groups:
        lines.extend(f'{indent}{field}: "{encode(value)}"' for field in fields.split())


def desktop_theme():
    lines = [
        'patch:',
        '  "style/color_scheme": typeshow_bamboo',
        '  "style/color_scheme_dark": typeshow_bamboo',
    ]
    for code, (name, background, surface, text, accent, selected) in PALETTES.items():
        lines.append(f'  "preset_color_schemes/typeshow_{code}":')
        lines.append(f'    name: 竹序 · {name}')
        colors(lines, '    ', [
            (surface, 'back_color candidate_back_color'),
            (background, 'border_color'),
            (text, 'text_color candidate_text_color comment_text_color'),
            (selected, 'hilited_text_color hilited_candidate_text_color hilited_comment_text_color'),
            (accent, 'hilited_back_color hilited_candidate_back_color'),
        ], bgr)
    return '\n'.join(lines) + '\n'


def trime_theme():
    # The host provides all key definitions, actions, layouts, and fallback colors.
    # Trime draws highlighted preedit text directly on the normal background.
    lines = [
        '__include: "tongwenfeng.trime:/"',
        'name: 竹序',
        'preset_color_schemes:',
        '  default:',
        '    __include: /preset_color_schemes/typeshow_bamboo',
        '    light_scheme: typeshow_bamboo',
        '    dark_scheme: typeshow_bamboo',
    ]
    for code, (name, background, surface, text, accent, selected) in PALETTES.items():
        lines.extend([f'  typeshow_{code}:', f'    name: 竹序 · {name}'])
        colors(lines, '    ', [
            (background, 'back_color keyboard_back_color border_color candidate_separator_color '
                         'text_back_color off_key_back_color key_border_color bgn bbs gnb'),
            (surface, 'key_back_color bkg baoe bh1 bh2 bh3 bh4'),
            (text, 'text_color hilited_text_color candidate_text_color comment_text_color key_text_color key_symbol_color '
                   'off_key_text_color label_color tkg th1 th2 th3 th4 tgn tbs gnt'),
            (accent, 'hilited_back_color hilited_candidate_back_color hilited_key_back_color '
                     'hilited_off_key_back_color preview_back_color on_key_back_color benter taoe bct0'),
            (selected, 'hilited_candidate_text_color hilited_comment_text_color '
                       'hilited_key_text_color hilited_key_symbol_color hilited_off_key_text_color '
                       'preview_text_color on_key_text_color tenter'),
        ], lambda rgb: '0xFF' + rgb)
    return '\n'.join(lines) + '\n'


def hamster_theme():
    lines = [
        'patch:',
        '  "keyboard/enableColorSchema": true',
        '  "keyboard/useColorSchemaForLight": typeshow_bamboo',
        '  "keyboard/useColorSchemaForDark": typeshow_ink',
        '  "keyboard/colorSchemas/+":',
    ]
    for code, (name, background, surface, text, accent, selected) in PALETTES.items():
        lines.extend([f'    - schemaName: typeshow_{code}', f'      name: 竹序 · {name}'])
        colors(lines, '      ', [
            (background, 'back_color border_color'),
            (surface, 'button_back_color'),
            (text, 'button_front_color button_swipe_front_color text_color '
                   'candidate_text_color comment_text_color label_color'),
            (accent, 'button_pressed_back_color hilited_candidate_back_color'),
            (selected, 'button_pressed_front_color hilited_candidate_text_color '
                       'hilited_comment_text_color hilited_candidate_label_color'),
        ], bgr)
    return '\n'.join(lines) + '\n'


def build():
    template = Template((RIME / 'schema.template.yaml').read_text(encoding='utf-8'))
    files = {path.name: path.read_bytes() for path in RIME.iterdir()
             if path.name != 'schema.template.yaml'}
    for mode, settings in MODES.items():
        schema_id = f'typeshow_{mode}'
        files[f'{schema_id}.schema.yaml'] = template.substitute(schema_id=schema_id, **settings)
        dictionary = (ENGINE / 'data' / f'{mode}.tsv').read_bytes()
        header = (f'# encoding: utf-8\n---\nname: {schema_id}\nversion: "1.0"\n'
                  'sort: by_weight\nuse_preset_vocabulary: false\n...\n')
        files[f'{schema_id}.dict.yaml'] = header.encode() + dictionary

    for frontend in ['squirrel', 'weasel']:
        files[f'{frontend}.custom.yaml.example'] = desktop_theme()
    files['typeshow.trime.yaml'] = trime_theme()
    files['hamster.custom.yaml.example'] = hamster_theme()
    for path in sorted((ENGINE / 'licenses').glob('*')):
        if path.is_file():
            files[f'licenses/{path.name}'] = path.read_bytes()
    files['README.md'] = (HERE / 'README.md').read_bytes()

    # Stable archive entries make it easy to check that the shipped ZIP matches source.
    output = HERE / 'typeshow-rime.zip'
    with NamedTemporaryFile(dir=HERE, suffix='.zip', delete=False) as temp:
        staged = Path(temp.name)
    try:
        with ZipFile(staged, mode='w') as archive:
            for name, content in sorted(files.items()):
                entry = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
                entry.compress_type = ZIP_DEFLATED
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, content)
        staged.chmod(0o644)
        staged.replace(output)
    finally:
        staged.unlink(missing_ok=True)
    print(f'{output.name} · {output.stat().st_size:,} bytes')


if __name__ == '__main__':
    build()
