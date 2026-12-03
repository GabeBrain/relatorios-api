"""Login local para o ensaio do Modelo 03. Senha oculta; nenhum segredo em arquivo/CLI."""
import argparse
import getpass
import json
import os
from pathlib import Path
import subprocess
import sys
import urllib.error
import urllib.request


def main():
    parser = argparse.ArgumentParser(description='Consulta autenticada de apartamentos para aluguel no 3T2026. Por padrão: somente Curitiba, filtros originais.')
    parser.add_argument('--coverage', action='store_true', help='Investigar também as cinco cidades vazias e Campo Largo, variando uma dimensão por consulta.')
    parser.add_argument('--check', action='store_true', help='Conferir instalação e parâmetros sem login nem consultas.')
    args = parser.parse_args()
    script = Path(__file__).with_name('modelo03-rental-coverage.mjs').resolve()
    if not script.is_file():
        print('Adaptador de consulta não encontrado.', file=sys.stderr)
        return 2
    if args.check:
        print('Pronto. Autenticação: POST oficial Geobrain. Consulta: POST, ALUGUEL, Apartamento, PR, coleta > 2026-06-30 e < 2026-10-01. Sem consultas neste check.')
        return 0
    if not sys.stdin.isatty():
        print('Abra este comando no seu terminal local para digitar o login. Não envie credenciais no chat.', file=sys.stderr)
        return 2
    email = input('E-mail do Geobrain: ').strip()
    password = getpass.getpass('Senha do Geobrain (não aparece): ')
    if not email or not password:
        print('Login não informado. Nenhuma consulta realizada.', file=sys.stderr)
        return 2
    request = urllib.request.Request(
        'https://app.geobrain.com.br/public-api/auth/login',
        data=json.dumps({'email': email, 'password': password}).encode('utf-8'),
        method='POST', headers={'Accept': 'application/json', 'Content-Type': 'application/json'},
    )
    password = ''
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            payload = json.load(response)
        token = payload.get('token')
        if not isinstance(token, str) or not token.strip():
            print('O login respondeu sem token no formato esperado. Nenhuma consulta realizada.', file=sys.stderr)
            return 2
    except urllib.error.HTTPError as error:
        print(f'Login não concluído (HTTP {error.code}). Confira seu acesso Geobrain. Nenhum segredo foi salvo.', file=sys.stderr)
        return 2
    except (urllib.error.URLError, TimeoutError, ValueError):
        print('Não foi possível concluir o login Geobrain. Confira a conexão. Nenhum segredo foi salvo.', file=sys.stderr)
        return 2
    request = None
    payload = None
    env = os.environ.copy()
    env['GEOBRAIN_TOKEN'] = token
    token = ''
    command = ['node', str(script)]
    if not args.coverage:
        command.extend(['--curitiba-only', '--original-only'])
    print('Login concluído. Consultando; o diagnóstico contém somente filtros e contagens. Os arquivos existentes são preservados.')
    try:
        return subprocess.run(command, cwd=script.parents[2], env=env, check=False).returncode
    finally:
        env.pop('GEOBRAIN_TOKEN', None)


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except (KeyboardInterrupt, EOFError):
        print('\nConsulta cancelada. Nenhuma credencial salva.')
        raise SystemExit(130)
