# Guide de montage du vrai robot

> **Ce robot n’a jamais été construit.** Faites vérifier le câblage, les fusibles et la batterie par quelqu’un
> de qualifié avant de brancher quoi que ce soit. Lire d’abord [SPECIFICATIONS.md](SPECIFICATIONS.md).

Copie lisible, en anglais comme l’original, du guide animé du modèle 3D. Fichier généré par
`python robot-reel/outils/guide.py` : modifier `projet/build_it.tab.txt`, pas cette page.

## À acheter, en plus des composants des spécifications

| Quantité | Article | Note |
| --- | --- | --- |
| — | Aluminium round tube, 20 mm outside, 2 mm wall | 300 mm × 20 mm × 20 mm. For the neck. It must slide into the 20 mm bearings. |
| — | Aluminium round tube, 6 mm outside, 1.5 mm wall | 250 mm × 6 mm × 6 mm. For the antenna. Its 3 mm bore takes three thin wires. |
| — | Mild steel flat bar, 30 × 10 mm | 500 mm × 30 mm × 10 mm. |
| 95 | M3 heat-set inserts, 4 mm long, for 4 mm holes |  |
| 1 | M4 heat-set insert, 4 mm long, for a 5.6 mm hole |  |
| 2 | M3 × 6 button-head screws | Besides those listed above. |
| 18 | M3 × 8 button-head screws | Besides those listed above. |
| 1 | M4 × 10 button-head screw |  |
| 3 | Shim washers, 4 × 8 × 0.5 mm |  |
| 8 | Self-tapping screws for plastic, 2 × 5 mm |  |
| 12 | Self-tapping screws for plastic, 2 × 6 mm |  |
| 10 | Self-tapping screws for plastic, 2 × 8 mm |  |
| 4 | Self-tapping screws for plastic, 2.5 × 6 mm |  |
| 1 | USB-C extension lead, plug to socket, about 15 cm | Rated for 3 A. Only if the power bank's own cable does not reach the power board. |
| 1 | Inline fuse holder with 3 A blade fuses | Goes in the 9 V red wire. Not more than 3 A: that is the main switch’s rating. |
| 5 | Self-resetting fuses (PTC), 0.65 A hold, 1.3 A trip | One for each large servo, such as Littelfuse RXEF065. One spare. |
| 5 | Self-resetting fuses (PTC), 0.25 A hold, 0.5 A trip | One for each small servo, such as Littelfuse RXEF025. One spare. |
| 1 | Test resistors, 10 W: 2.7 Ω and 6.8 Ω | One of each, to try the fuses. |
| 1 | USB-C plug with two bare wires | About 60 cm. Feeds 5 V to the face display. |
| 1 | Servo extension lead, 60 cm | For the nod servo. |
| 4 | Servo extension leads, 30 cm | For the arm servos. |
| 1 | 74AHCT125 chip | Lifts the two light signals, keys and antenna, from 3.3 V to 5 V. |
| 2 | 1000 µF 10 V capacitors |  |
| 1 | Resistors: 330 Ω, 2.2 kΩ, 4.7 kΩ, 10 kΩ, 22 kΩ, 47 kΩ | One small assortment, 1/4 W. |
| 60 | Jumper wires with sockets, 20 cm |  |
| 1 | Silicone wire: 20 gauge red and black, 28 gauge in several colours | The 28 gauge must be thin-skinned, 1.2 mm outside or less: three go down the antenna. |
| 1 | 0.1 µF ceramic capacitor | For the antenna's light. |
| 1 | 3-way plug and socket on wires, JST-SM | So that the head shell can still come off. |
| — | Heat-shrink tube, small cable ties, foam tape |  |
| — | Hook-and-loop strap, 20 mm wide | Two pieces, 25 cm each, for the power bank. |
| — | Superglue gel, hot glue and clear two-part epoxy | Epoxy for the antenna’s ball. Superglue fogs clear acrylic, and threadlocker cracks it. |
| — | PLA, PETG and flexible TPU filament | Brown, dark grey, light grey, orange, yellow, green, red, blue and pale translucent. Any one PETG will do for the hidden parts. |

## Outils

- 3D printer
- Soldering iron, with a tip for heat-set inserts
- 2 mm and 2.5 mm hex keys, one of them long
- Small Phillips screwdrivers
- 5.5 mm wrench and two 10 mm wrenches
- Multimeter
- Servo tester
- Wire strippers and side cutters
- Hacksaw, vise and file
- Drill with 3.3 mm, 5.3 mm and 8 mm bits
- M6 tap and M6 die, with their handles
- Computer with a USB cable
- Safety glasses

## Avant de commencer

### Check the bought parts first

- Before printing, measure one large servo: its ear holes should be 49.5 mm apart one way and 10 mm the other, and its case 40 × 20 mm.
- Measure the display: 164 × 97 mm.
- If yours differ, change the design before you print.

### Know the antenna's ball

- Use clear acrylic, not real glass: glass breaks into sharp pieces.
- The ball is small enough to choke a small child. Screw it on and glue it, and throw it away if it cracks or loosens.
- A clear ball can focus the sun. Do not leave him in strong sun near curtains or paper.

### Know what this kit leaves out

- The two programs are written, but have never run on a real board. They are in the folder robot-reel of github.com/Sterenna-studio/lemegeton-core.
- This design has not been built. Have someone who knows electronics check your wiring before you connect the power bank.

## Fabriquer les pièces

Le reste des pièces s’imprime en 3D.

### Saw the neck tube

- Clamp it gently in a vise with cloth round it.
- Cut 76 mm with a hacksaw and file both ends smooth, inside too: wires rub there.

### Saw the antenna stem

- Clamp the tube gently between two grooved wooden blocks.
- Cut 48.5 mm with a hacksaw. Round both mouths inside with a small file, until a wire slides through without a scratch.

### Saw four steel weights

- Clamp the bar in a vise and cut with a hacksaw.
- File the edges and wipe off the oil.

### Get the smoked window cut

Pièces : `window`

- Send the drawing to a laser-cutting service.
- Ask for 2 mm smoked, see-through acrylic, about 30 to 50 % light.

### Drill the neck tube

Pièces : `neck_tube`

- Clamp the tube in a vise, in a drilled wooden block, never in your hand: the bit can grab it and spin it. Mark each hole with a centre punch, and step up to 8 mm through smaller bits.
- Wear safety glasses.
- Drill the two 3.3 mm holes right through, in line with each other.
- Drill 8 mm holes for the wire window, on the back only, and file it to shape. File off every sharp edge.

### Thread both ends of the stem

Pièces : `antenna`

- Hold it upright between grooved wooden blocks in a vise.
- Cut an M6 thread with a die and a drop of oil: 8 mm long on the top end, 13 mm on the other. Turn back often to break the chips, then clean the bore.

### Drill the clear ball

Pièces : `antenna_globe`

- Bore an 18 mm hole in two wooden blocks and clamp the ball between them, never in your hand. Wear safety glasses.
- Drill 5.3 mm wide and 20.5 mm deep toward the middle, slowly, with a little water, and clear the chips often.

### Tap the ball

Pièces : `antenna_globe`

- Keep the ball in its blocks. Cut the M6 thread by hand in the first 7.5 mm only, turning back often.
- Wash with soapy water, not alcohol: it can crack acrylic.

## Assembler, câbler, essayer

### 1. Melt in the threaded inserts

- Set the iron to about 240 °C. Press each insert in slowly until flush, then let it cool.
- M3 ones go in every 4 mm hole of the deck, neck, nod frame, head shell, head front, torso front, legs, feet, soles, battery tray, upper arms, arm covers and hands: 82 in all.
- The one M4 insert goes in the neck cradle's left side.

### 2. Centre all eight servos

- Give the servo tester 5 V from a USB supply.
- Set each servo to the middle, unplug it, and do not turn its shaft again.
- Mark them: head turn, nod, shoulder left and right, spread left and right, elbow left and right. His left is on your right when he faces you.

### 3. Mount the ball casters

- Turn each sole over. Drop the caster in its pocket, ball outward.
- Fix with two 2 × 6 mm screws.

### 4. Fit the edge sensors and pads

- Solder three 25 cm wires on each of the four sensors: red to VIN, black to GND, yellow to OUT.
- Lay each in its bed, eye down, and hold it with a little hot glue at the edges. Keep glue off the eye.
- Glue a dark pad in each slot under the toe and heel. They stay just off the floor and should catch him if he rocks.

### 5. Fit the wheel motors

- Press a wheel on each motor's shaft, held straight.
- Lay the motor in its cradle with the wheel in the slot.
- Screw the clamp down with two M3 × 8. The wheel must turn without rubbing.

### 6. Tape in the steel weights

- Stack two bars in each foot with strong foam tape under each.
- They must not shift: their weight low down is meant to keep him upright.

### 7. Bolt the feet to the legs

- Slide both dark rings on each leg and fix them with a dab of glue.
- Hold the leg on the shoe and screw up from inside with four M3 × 12.

### 8. Close the feet

- Plug each motor's cable in. Lead it and the sensor wires up through the leg, then label them left or right.
- Fix each sole with four flat M3 × 10. No wire may touch a wheel.

### 9. Bolt the legs to the torso

- Pull the wires up through the holes in the torso's floor.
- Screw down from inside with eight M3 × 10.

### 10. Fit the speaker

- Tip the speaker into its fence, face down, back edge first. Foam tape at the ends stops it rattling.

### 11. Build the servo deck

- Press the two 20 × 32 mm bearings in, one from each end. Push on the outer ring only.
- Screw both shoulder servos in with M3 × 6, shafts outward and near the top.
- Stick the USB-C power board in its rim on the back with foam tape, socket down. Solder two 25 cm wires to its + and – first.

### 12. Add the head-turn servo

- Screw a disc horn under the neck coupling with four M3 × 8.
- Hold it between the deck's legs, wire window to the back.
- Push the servo up into the horn and fix its ears with four M3 × 8.
- With a long screwdriver, down through the bearings, drive the horn's centre screw.

### 13. Hang the deck in the torso

- Slide it straight in from the back.
- Fix it from above with eight M3 × 8.

### 14. Fit the battery tray

- Lay a 25 cm hook-and-loop strap in each channel underneath, ends hanging out.
- Slide the tray in behind the head-turn servo.
- Fix it from below with two M3 × 8. Reach in over the feet with the short arm of the hex key. Both go in beside the power bank, not under it.

### 15. Fit the neck

- Push the tube into the neck, wire window to the back. Lock it with the M3 × 35 screw and a nut.
- With its small front lug toward the keyboard, lower it through the bearings into the coupling. Push the M3 × 30 through from the back and hold its nut in front, through the keyboard opening.

### 16. Fit the nod servo

- Slide it into the neck cradle, shaft at the bottom.
- Fix with four M3 × 8, then add a disc horn and its centre screw.
- Plug in the 60 cm extension and lead it down the tube.

### 17. Solder the key switches

- Cut the prototyping board to size and solder in the switches: five in the long column and one on the small piece.
- Run one black ground wire to every switch.
- Give each switch its own resistor to one shared yellow wire: none for the green key, then 2.2, 4.7, 10, 22 and 47 kΩ from top to bottom.

### 18. Fit the lights and switches

- Cut the strip into one piece of 6 lights and four of 7. Stick them on the light board, arrows all pointing the same way.
- Glue both switch boards in their beds.

### 19. Chain the light strips

- Join each strip's DOUT to the next one's DIN through the holes in the board.
- Join every 5V to 5V and every GND to GND.
- Check with the meter that 5V and GND do not touch.

### 20. Mount the circuit boards

- Screw the servo driver down with 2.5 × 6 mm screws and the servo supply with 2 × 6 mm.
- Hold the others in their rims with foam tape.
- Solder their pin strips on first.

### 21. Close the keyboard

- Lay the plate face down. Drop in the keys, then the sheet of letter keys.
- Put the light board on and fix with four 2 × 8 mm screws. Every key must click and spring back.
- Glue the badge on the front.

### 22. Wire the power side

- Leave the power bank out.
- Set the USB-C power board to 9 V, as its maker shows.
- Run its + through the 3 A fuse, then the main switch, to VIN on both supplies. Run its – straight to GND on both.
- Use 20 gauge wire, and leave 20 cm to the switch so the back can come off.
- With the switch off, the meter must show no link from + to –.

### 23. Test the voltages alone

- Join only the power bank, power board and supplies. Switch on.
- Measure 9 V on the power board, then 5 V on both supplies.
- If any is wrong, switch off and stop there: a wrong voltage ruins the other boards.
- Then unplug the bank.

### 24. Make the servo fuse board

- Solder a row of eight 3-pin plugs, a terminal and eight fuses on a 38 × 30 mm board. Keep a gap between fuses: a tripped one gets very hot.
- Link every ground pin to –.
- Run + to one leg of each fuse, and its other leg to one red pin only. Plugs 0 to 3 get the 0.65 A fuses, 4 to 7 the 0.25 A ones.
- With the meter, + and – must not touch.
- Fix it behind the servo deck with four 2 × 6 mm screws.

### 25. Try the fuses

- Lay the 2.7 Ω resistor on a ceramic tile, away from the power bank. It gets hot enough to burn: do not touch it.
- Feed the terminal 5 V from the large supply. Join the resistor from red pin 0 to ground, with the meter in line.
- About 1.6 A should fall to almost nothing within a minute or two. Switch off, let it cool, and try pins 1 to 3.
- Do the same on pins 4 to 7 with 6.8 Ω, from about 0.6 A.
- If one never trips, do not use it.

### 26. Wire the servo supply

- The large 5 V supply feeds only the servos and wheels. Its OUT and GND go to the fuse board’s terminal, and to VM and GND on the wheel driver.
- Put one 1000 µF capacitor across the fuse board’s terminal, its striped leg to –.
- Leave V+ on the servo driver empty: power that comes that way would skip the fuses.
- Use 20 gauge wire here.

### 27. Wire 5 V to the boards

- The small 5 V supply feeds the rest. Its OUT and GND go to: body computer 5V and G, sound amplifier VIN and GND, and the first strip's 5V and GND.
- Put the other 1000 µF capacitor across the strip's 5V and GND.
- All grounds join, but never the two 5 V outputs. Use 22 gauge wire or thicker for this 5 V.
- Make the computer's 5V wire a plug, and pull it off whenever its USB cable is in.

### 28. Wire the servo driver's signals

- Computer to servo driver: 3V3 to VCC, G to GND, 8 to SDA, 9 to SCL, 47 to OE.
- Add 10 kΩ from OE to VCC, so the servos stay off until the program starts.
- Never join VCC to V+.
- Outputs 0 to 7: run each PWM pin to the signal pin of the same number on the fuse board. Signal wires only.

### 29. Wire the wheel driver

- Computer 11 to AIN1, 12 to AIN2, 13 to BIN1, 14 to BIN2, 21 to SLP.
- Add 10 kΩ from SLP to GND, so the wheels stay off until the program starts.

### 30. Wire the sound and lights

- Computer 39 to BCLK, 40 to LRC and 41 to DIN on the sound amplifier.
- Computer 42 goes to an input of the 74AHCT125. Its output goes through 330 Ω to DIN on the first strip.
- Feed the chip 5 V and ground, and tie that gate's enable pin to ground.
- The antenna has its own signal: computer 48 to a second input of the chip, its output through another 330 Ω to the green wire that goes up the neck. Tie that enable pin to ground too.

### 31. Wire the working keys

- Shared yellow wire of the keys to computer 10, with 10 kΩ from there to 3V3.
- Black wire to G.
- Each key now gives its own voltage on that one pin.

### 32. Plug in the feet

- Motor wires: left to AOUT1 and AOUT2, right to BOUT1 and BOUT2 on the wheel driver.
- Encoders: supply to 3V3 and G. Left outputs to 15 and 16, right to 17 and 18.
- Sensors: red to 3V3, black to G. Left toe to 1, left heel to 2, right toe to 4, right heel to 5.
- Use 3V3 only: 5 V would harm the computer's pins.

### 33. Put servos in the upper arms

- Spread servo: lay it in from the back, shaft to the front, and fix its ears with its own screws.
- Elbow servo: drop it in from the back, shaft outward.
- Add the 30 cm extensions and lead them out on the inner side.

### 34. Close the upper arms

- Put each cover on with three 2 × 8 mm screws.
- Nothing may pinch the leads.

### 35. Set the arm servo horns

- Use the one-armed horns that came with the servos.
- With the tester, turn the spread servo to about 20° from the end where the arm hangs down, and the elbow servo to about 20° from the end where it is straight.
- Press each horn on: spread horn toward the body, elbow horn straight down. Fit the centre screws.

### 36. Add the forearms and hands

- Glue the cuff round the hand's peg, push the peg into the forearm and lock it with one M3 × 8 from behind.
- Slide the forearm up over the elbow horn. Fix the horn with two 2 × 5 mm screws and the other side with one M3 × 8.

### 37. Fit the shoulder hubs

- Stretch the orange band into each hub's groove.
- Screw a disc horn on each shoulder servo through the round hole in the case, with its centre screw.
- With the servo still centred, set the hub level, ears outward, its small key in the slot in front of the round hole, and fix it with four M3 × 8.

### 38. Hang the arms

- Slide each arm into its hub from outside, the horn along its channel.
- Fix the horn with two 2 × 5 mm screws in front, and the back with one M3 × 8.
- Lead the servo wires in through the slot behind the shoulder. Leave a loose loop, then raise and spread the arm by hand: no wire may pull.

### 39. Plug in the eight servos

- Plug them into the fuse board, never the servo driver. Brown or black wire to ground, orange or yellow to signal:
- 0 head turn, 1 nod
- 2 left shoulder, 3 right shoulder
- 4 left spread, 5 left elbow
- 6 right spread, 7 right elbow

### 40. Mount the keyboard

- Solder the speaker's two wires to the sound amplifier's output, long enough to swing the keyboard out.
- Tuck the wires in, clear of the neck and shoulders.
- Fix the keyboard with four M3 × 8.

### 41. Build the head front

- Lay the frame face down. Drop in the smoked window, then the screen, both free of dust.
- Hold them with the clamp and four M3 × 8, just snug: too tight cracks the screen.

### 42. Add the side buttons

- Solder six switches on the long board, wired like the keys: from top to bottom none, 2.2, 4.7, 10, 22 and 47 kΩ.
- Drop the six button caps in their holes, then fix the board with two M3 × 6.

### 43. Glue the front trim

- Glue the green rim on the bezel, then the bezel round the window.
- Hold it with tape while it sets.

### 44. Wire the antenna's light

- Sand the light's rim down to its 5 mm body. Find its four legs in its own data sheet: makers order them differently.
- Trim them to 3.5 mm. Solder a red wire to 5 V, black to ground, green to data in, each 25 cm. Leave data out free.
- Cover each joint with thin heat-shrink. Lead the wires down the stem until the joints are just above it.
- Below the stem, solder the 0.1 µF capacitor across red and black, then the 3-way plug.
- Check that no wire touches the metal stem.

### 45. Screw on the clear ball

- First light it from a 5 V test program and try red, green and blue.
- Put clear epoxy on the short thread only, screw the ball on until the light sits in its hole, and leave it a day.
- Then pull and twist hard. If it moves, do not use it.
- Run one nut and one wide washer up the long thread.

### 46. Prepare the head shell

- Fix the volume control through the right-hand cheek with its nut, and push the knob on. That cheek is his left.
- Put the antenna through the top of the head. Inside, add the other wide washer and nut. Hold the outer nut and tighten the inner one gently: the top is plastic.
- Press the small bearing in the nod frame, then fix the frame to the head's floor from below with four M3 × 8.

### 47. Set the head on the neck

- Lead the wires for the head down the tube first: display 5 V pair, buttons, volume, 3V3, and the antenna’s red, black and green.
- Lower the head over the neck, nod servo centred and head level.
- Fix the horn with four M3 × 10.
- Other side: put the three shims between the neck and the bearing, then the M4 × 10 screw. A longer one would hit the servo.

### 48. Wire the head to the body

- Buttons: shared wire to computer 7, with 10 kΩ from there to 3V3. Ground wire to G.
- Volume: middle leg to 6, outer legs to 3V3 and G.
- Display: its 5 V pair to the small 5 V supply's OUT and GND.
- Antenna: join its 3-way plug. Red to the small 5 V supply's OUT, black to GND, green to the 330 Ω from the chip.
- Leave a loose loop at both ends of the tube, then turn the head 45° each way by hand, servo unplugged. Nothing may pull.

### 49. Load the two programs

- Main switch off, computer's 5V plug off. Then connect USB, first to the body computer, then to the display.
- The display draws the face. The two talk by radio (ESP-NOW), so no signal wire runs between them.
- Read robot-reel/README.md first: it gives the set-up of each servo, wheel and edge sensor. He refuses to wake up until all eight servos are set.
- To let him drive, lift him for a moment: each edge sensor must first show that it sees a drop.
- The program must move one large servo at a time, or two small ones, with the wheels stopped. Between moves it should stop the servos’ signals, so a stuck one does not keep pushing: these servos cannot report a jam.
- It must keep all lights, the antenna too, under 20 % brightness, and stop everything if it hears nothing for a second.
- Forward: 80 mm/s at most. Speed up at 0.5 m/s² and brake at 0.8 m/s². Read the edge sensors at least 100 times a second and brake at once when one sees no table.
- Backward: 50 mm/s, straight, 60 mm at most, and only over ground he has just driven.

### 50. Try each joint, wheels lifted

- Prop him so both wheels turn free. Keep fingers and hair away from the joints and wheels.
- Switch on and move one servo at a time, a few degrees first.
- Keep to: head turn ±45°, nod 9° down and 14° up, shoulders 45° back and 80° forward, spread 0 to 110°, elbow 0 to 100°. Shoulder and elbow together must stay under 110°, or the hand meets the head.
- Printed stops come 1.5 to 5° after these. If a joint leans on one, switch off and set its horn again.
- If a servo goes limp, its fuse has tripped: switch off, free the joint and wait a few minutes.
- If he restarts, too much moves at once: the power bank gives 27 W at 9 V, by its maker's figures.
- Switch off at any smell, heat or buzzing.

### 51. Close the head

- Plug the display's USB-C lead and the button wires in.
- Put the front on and fix it with four M3 × 20 through the corners.

### 52. Strap in the power bank

- Stand it in the tray, port end toward his left. Bring both straps up and close them over the top, just snug, the overlap toward the back, clear of the fuse board.
- Leave the space behind it empty: it is there in case the bank swells.
- Plug its own built-in cable into the USB-C power board, with the extension lead if it is short.
- Plug the charging socket's lead into the bank's USB-C port.
- Never open, drill or squeeze the bank. Take it out if it swells or gets hot.

### 53. Close the back

- Glue the name on its plate and the plate in its recess.
- With the switch off, tuck the wires in.
- Slide the back straight on: its two lips go inside the front's cheeks, and its roof meets the front's. Fix it with four M3 × 12.

### 54. Glue on the orange marks

- Two on the chin and two on each toe, with tiny dots of glue.

### 55. First drive, on the floor

- Start on the floor, not on a table, and stay beside him.
- Try the edge sensors on a low board before you trust them. They should stop him at an edge, but a dark or shiny table can fool them.
- Do not leave him running alone.

### 56. Charge him

- Switch him off first, every time. The bank's maker does not say it can charge and power him at once.
- Plug a USB-C charger into the socket on his back. The back stays on.
- Charge him where you can see him, on a hard surface.
