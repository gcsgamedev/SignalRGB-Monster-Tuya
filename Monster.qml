import QtQuick 2.15
import QtQuick.Controls 2.15
Item {
    anchors.fill: parent
    Column {
        spacing: 12
        anchors.centerIn: parent
        Label { text: "Monster Tuya - Registration Only"; font.pixelSize: 20 }
        Label { text: "No RGB commands will be sent." }
        Label { text: "Expected devices: Light Bar Right and Light Bar Left" }
        Label { text: "Registered controllers: " + service.controllers.length }
        Repeater {
            model: service.controllers
            delegate: Label { text: model.modelData.obj.name }
        }
    }
}
