# the painter rests while a sculptor works, and paints on when no sculptor is left
P='^[^ ]*python genf[.]py'; S='^[^ ]*python shapes[.]py'
while true; do
  for p in $(pgrep -f "$P"); do if pgrep -f "$S" >/dev/null; then kill -STOP $p; else kill -CONT $p; fi; done; sleep 5
done
